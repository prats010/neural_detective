"""
Chat Router — RAG-powered chat endpoint using ChromaDB retrieval + Groq LLM.
"""

import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from groq import Groq

from services import embedder, graph_store

router = APIRouter()

# Singleton Groq client
_groq_client = None


def _get_groq_client() -> Groq:
    global _groq_client
    if _groq_client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY environment variable not set")
        _groq_client = Groq(api_key=api_key)
    return _groq_client


class ChatRequest(BaseModel):
    session_id: str
    question: str


CHAT_SYSTEM_PROMPT = """You are Neural Detective, an AI investigation assistant analyzing a knowledge graph.
You have access to a knowledge graph and relevant document chunks.

Use the provided context to answer questions accurately. If the context doesn't contain 
enough information, say so honestly. Reference specific entities and connections from the 
graph when relevant.

Be concise, analytical, and precise — like an intelligence analyst presenting findings.
Use bullet points for lists. Reference entities by name."""


@router.post("/chat")
async def chat(request: ChatRequest):
    """
    RAG-powered chat: embed question → retrieve relevant chunks → generate answer with Groq.
    """
    session_id = request.session_id
    question = request.question

    if not question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    # Check if session exists
    graph = graph_store.get_graph(session_id)
    if graph is None:
        raise HTTPException(status_code=404, detail=f"No data found for session: {session_id}")

    # RAG: retrieve relevant chunks from ChromaDB
    retrieval = embedder.query(session_id, question, n_results=5)
    retrieved_docs = retrieval.get("documents", [])
    retrieved_ids = retrieval.get("ids", [])

    # Build graph context summary
    graph_data = graph_store.serialize_graph(graph)
    node_summary = ", ".join(
        f"{n['label']} ({n['type']})" for n in graph_data["nodes"][:30]
    )
    edge_summary = ", ".join(
        f"{e['source']} → {e['target']} ({e['relation']})"
        for e in graph_data["edges"][:20]
    )

    # Build context for LLM
    chunks_context = "\n\n---\n\n".join(
        f"[Source Chunk {i + 1}]\n{doc}"
        for i, doc in enumerate(retrieved_docs)
    )

    user_prompt = f"""KNOWLEDGE GRAPH CONTEXT:
Entities: {node_summary}
Relationships: {edge_summary}

RETRIEVED DOCUMENT CHUNKS:
{chunks_context}

QUESTION: {question}

Provide a thorough answer based on the graph and document context above."""

    # Model fallback chain (same as extractor)
    CHAT_MODELS = [
        "llama-3.1-8b-instant",
    ]

    last_error = None
    for model in CHAT_MODELS:
        try:
            print(f"Trying chat with model: {model}")
            client = _get_groq_client()
            response = client.chat.completions.create(
                messages=[
                    {"role": "system", "content": CHAT_SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
                model=model,
                temperature=0.3,
                max_tokens=2048,
            )

            answer = response.choices[0].message.content
            print(f"Chat succeeded with {model}")

            # Find related nodes (nodes mentioned in the answer)
            related_nodes = []
            for node in graph_data["nodes"]:
                if (
                    node["label"].lower() in answer.lower()
                    or node["id"].lower() in answer.lower()
                ):
                    related_nodes.append(node["id"])

            return {
                "answer": answer,
                "sources": retrieved_ids,
                "related_nodes": related_nodes[:10],
                "chunks_used": len(retrieved_docs),
            }

        except Exception as e:
            last_error = e
            error_str = str(e)
            # If rate-limited (429), try the next model
            if "429" in error_str or "rate_limit" in error_str.lower():
                print(f"Rate limited on {model}, trying fallback...")
                continue
            # For other errors, fail immediately
            raise HTTPException(
                status_code=500,
                detail=f"Chat generation failed: {error_str}"
            )

    # All models exhausted
    raise HTTPException(
        status_code=429,
        detail=f"All models rate-limited. Please wait a few minutes and try again. Last error: {str(last_error)}"
    )

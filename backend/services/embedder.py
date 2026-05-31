"""
Embedder — Handles sentence-transformer embeddings and ChromaDB vector storage.
Singleton model loader to avoid reloading the model on every request.
"""

import chromadb
from sentence_transformers import SentenceTransformer
from typing import Optional

# Singleton instances
_model: Optional[SentenceTransformer] = None
_chroma_client: Optional[chromadb.Client] = None


def _get_model() -> SentenceTransformer:
    """Lazy-load the sentence transformer model (singleton)."""
    global _model
    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model


def _get_chroma_client() -> chromadb.Client:
    """Lazy-load the ChromaDB client (singleton, in-memory)."""
    global _chroma_client
    if _chroma_client is None:
        _chroma_client = chromadb.Client()
    return _chroma_client


def get_or_create_collection(session_id: str) -> chromadb.Collection:
    """Get or create a ChromaDB collection for a session."""
    client = _get_chroma_client()
    # ChromaDB collection names must be alphanumeric with underscores/hyphens
    safe_name = f"session_{session_id.replace('-', '_')}"
    return client.get_or_create_collection(
        name=safe_name,
        metadata={"hnsw:space": "cosine"},
    )


def embed_and_store(
    session_id: str,
    chunks: list[str],
    metadatas: list[dict],
) -> list[str]:
    """
    Embed text chunks and store them in ChromaDB.
    Returns list of chunk IDs.
    """
    if not chunks:
        return []

    model = _get_model()
    collection = get_or_create_collection(session_id)

    # Generate embeddings
    embeddings = model.encode(chunks, show_progress_bar=False).tolist()

    # Generate unique IDs for each chunk
    existing_count = collection.count()
    ids = [f"chunk_{existing_count + i}" for i in range(len(chunks))]

    # Store in ChromaDB
    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas,
    )

    return ids


def query(
    session_id: str,
    question: str,
    n_results: int = 5,
) -> dict:
    """
    Query ChromaDB for similar chunks.
    Returns: { documents: [...], metadatas: [...], ids: [...], distances: [...] }
    """
    model = _get_model()
    collection = get_or_create_collection(session_id)

    if collection.count() == 0:
        return {"documents": [], "metadatas": [], "ids": [], "distances": []}

    # Embed the question
    query_embedding = model.encode([question], show_progress_bar=False).tolist()

    # Query ChromaDB
    actual_n = min(n_results, collection.count())
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=actual_n,
    )

    return {
        "documents": results.get("documents", [[]])[0],
        "metadatas": results.get("metadatas", [[]])[0],
        "ids": results.get("ids", [[]])[0],
        "distances": results.get("distances", [[]])[0],
    }

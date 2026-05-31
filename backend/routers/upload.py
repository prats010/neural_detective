"""
Upload Router — Handles file upload, parsing, chunking, embedding, and entity extraction.
"""

import os
import uuid
import tempfile
from fastapi import APIRouter, UploadFile, File, HTTPException

from langchain_community.document_loaders import (
    PyPDFLoader,
    CSVLoader,
    TextLoader,
)
from langchain_text_splitters import RecursiveCharacterTextSplitter

from services import embedder, extractor, graph_store

router = APIRouter()

# Allowed file extensions and their loader mappings
ALLOWED_EXTENSIONS = {".pdf", ".py", ".js", ".ts", ".csv", ".txt", ".md"}

# Text splitter configuration
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=800,
    chunk_overlap=100,
    length_function=len,
    separators=["\n\n", "\n", ". ", " ", ""],
)


def _get_file_extension(filename: str) -> str:
    """Extract file extension in lowercase."""
    _, ext = os.path.splitext(filename)
    return ext.lower()


def _load_document(file_path: str, extension: str) -> list:
    """Load a document using the appropriate LangChain loader."""
    try:
        if extension == ".pdf":
            loader = PyPDFLoader(file_path)
        elif extension == ".csv":
            loader = CSVLoader(file_path=file_path)
        else:
            # .py, .js, .ts, .txt, .md — all treated as plain text
            loader = TextLoader(file_path, encoding="utf-8")

        return loader.load()
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to parse file: {str(e)}"
        )


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Upload a file for entity extraction and knowledge graph building.
    
    Accepts: PDF, .py, .js, .ts, .csv, .txt, .md
    Returns: session_id, node_count, edge_count, graph_json, filename
    """
    # Validate file extension
    extension = _get_file_extension(file.filename or "unknown.txt")
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {extension}. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )

    # Generate session ID
    session_id = str(uuid.uuid4())[:12]

    # Save uploaded file to temp location
    try:
        content = await file.read()
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension,
            mode="wb",
        ) as tmp:
            tmp.write(content)
            tmp_path = tmp.name
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    try:
        # Load document using LangChain
        documents = _load_document(tmp_path, extension)

        if not documents:
            raise HTTPException(status_code=400, detail="No content could be extracted from the file.")

        # Combine all document text
        full_text = "\n\n".join(doc.page_content for doc in documents)

        # Chunk the text
        chunks = text_splitter.split_text(full_text)

        if not chunks:
            raise HTTPException(status_code=400, detail="No text chunks could be created from the file.")

        # Embed and store chunks in ChromaDB
        metadatas = [
            {
                "source": file.filename or "unknown",
                "chunk_index": i,
                "session_id": session_id,
            }
            for i in range(len(chunks))
        ]
        embedder.embed_and_store(session_id, chunks, metadatas)

        # Extract entities from each chunk and merge graphs
        for chunk in chunks:
            chunk_graph = extractor.extract_and_build_graph(chunk)
            graph_store.merge_graph(session_id, chunk_graph)

        # Get the final merged graph
        final_graph = graph_store.get_graph(session_id)
        graph_json = graph_store.serialize_graph(final_graph)

        return {
            "session_id": session_id,
            "filename": file.filename,
            "node_count": len(graph_json["nodes"]),
            "edge_count": len(graph_json["edges"]),
            "chunk_count": len(chunks),
            "graph_json": graph_json,
        }

    finally:
        # Clean up temp file
        try:
            os.unlink(tmp_path)
        except OSError:
            pass

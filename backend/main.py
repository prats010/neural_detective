"""
Neural Detective — Backend API
FastAPI server with RAG-powered knowledge graph extraction.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from routers import upload, graph, chat

app = FastAPI(
    title="Neural Detective API",
    description="RAG-powered knowledge graph investigation tool",
    version="1.0.0",
)

# CORS — allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(upload.router, tags=["Upload"])
app.include_router(graph.router, tags=["Graph"])
app.include_router(chat.router, tags=["Chat"])


@app.get("/")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "operational",
        "service": "Neural Detective API",
        "version": "1.0.0",
    }

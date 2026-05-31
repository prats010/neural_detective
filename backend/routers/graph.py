"""
Graph Router — Endpoints for graph retrieval, path finding, centrality, and anomaly detection.
"""

from fastapi import APIRouter, HTTPException, Query

from services import graph_store

router = APIRouter(prefix="/graph")


@router.get("/{session_id}")
async def get_graph(session_id: str):
    """Return the full serialized graph for a session."""
    graph = graph_store.get_graph(session_id)
    if graph is None:
        raise HTTPException(status_code=404, detail=f"No graph found for session: {session_id}")

    return graph_store.serialize_graph(graph)


@router.get("/{session_id}/path")
async def get_shortest_path(
    session_id: str,
    from_node: str = Query(..., description="Source node ID"),
    to_node: str = Query(..., description="Target node ID"),
):
    """Find the shortest path between two nodes."""
    graph = graph_store.get_graph(session_id)
    if graph is None:
        raise HTTPException(status_code=404, detail=f"No graph found for session: {session_id}")

    result = graph_store.find_shortest_path(graph, from_node, to_node)
    if result is None:
        raise HTTPException(
            status_code=404,
            detail=f"No path found between '{from_node}' and '{to_node}'"
        )

    return result


@router.get("/{session_id}/central")
async def get_central_nodes(session_id: str):
    """Get top 10 most connected nodes by degree centrality."""
    graph = graph_store.get_graph(session_id)
    if graph is None:
        raise HTTPException(status_code=404, detail=f"No graph found for session: {session_id}")

    return {
        "central_nodes": graph_store.get_central_nodes(graph, top_n=10)
    }


@router.get("/{session_id}/anomalies")
async def get_anomalies(session_id: str):
    """
    Get anomaly nodes — nodes with centrality > 2 standard deviations from mean.
    These are unusually highly-connected nodes that may be worth investigating.
    """
    graph = graph_store.get_graph(session_id)
    if graph is None:
        raise HTTPException(status_code=404, detail=f"No graph found for session: {session_id}")

    anomalies = graph_store.get_anomalies(graph)
    return {
        "anomalies": anomalies,
        "count": len(anomalies),
    }

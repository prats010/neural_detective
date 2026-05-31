"""
Graph Store — In-memory storage for NetworkX graphs keyed by session_id.
"""

import networkx as nx
from typing import Optional

# In-memory storage: { session_id: nx.DiGraph }
_graphs: dict[str, nx.DiGraph] = {}


def get_graph(session_id: str) -> Optional[nx.DiGraph]:
    """Retrieve a graph by session ID."""
    return _graphs.get(session_id)


def set_graph(session_id: str, graph: nx.DiGraph) -> None:
    """Store a graph by session ID."""
    _graphs[session_id] = graph


def merge_graph(session_id: str, new_graph: nx.DiGraph) -> nx.DiGraph:
    """
    Merge a new graph into the existing graph for a session.
    If no existing graph, the new graph becomes the stored graph.
    Handles deduplication by node ID.
    """
    existing = _graphs.get(session_id)
    if existing is None:
        _graphs[session_id] = new_graph
        return new_graph

    # Merge nodes (update attributes if node already exists)
    for node_id, attrs in new_graph.nodes(data=True):
        if existing.has_node(node_id):
            # Update attributes, keeping existing ones
            existing.nodes[node_id].update(attrs)
        else:
            existing.add_node(node_id, **attrs)

    # Merge edges (update attributes if edge exists, add if not)
    for u, v, attrs in new_graph.edges(data=True):
        if existing.has_edge(u, v):
            existing.edges[u, v].update(attrs)
        else:
            existing.add_edge(u, v, **attrs)

    return existing


def serialize_graph(graph: nx.DiGraph) -> dict:
    """
    Serialize a NetworkX DiGraph to JSON for the frontend.
    Returns: { nodes: [...], edges: [...] }
    """
    if graph is None or len(graph.nodes) == 0:
        return {"nodes": [], "edges": []}

    # Calculate degree centrality for node weights
    centrality = nx.degree_centrality(graph)

    nodes = []
    for node_id, attrs in graph.nodes(data=True):
        nodes.append({
            "id": node_id,
            "label": attrs.get("label", node_id),
            "type": attrs.get("type", "other"),
            "weight": round(centrality.get(node_id, 0), 4),
            "description": attrs.get("description", ""),
        })

    edges = []
    for u, v, attrs in graph.edges(data=True):
        edges.append({
            "source": u,
            "target": v,
            "relation": attrs.get("relation", "related_to"),
            "weight": attrs.get("weight", 0.5),
        })

    return {"nodes": nodes, "edges": edges}


def get_anomalies(graph: nx.DiGraph) -> list[dict]:
    """
    Find anomaly nodes — those with centrality > 2 standard deviations from mean.
    """
    if graph is None or len(graph.nodes) < 3:
        return []

    centrality = nx.degree_centrality(graph)
    values = list(centrality.values())
    mean = sum(values) / len(values)
    variance = sum((v - mean) ** 2 for v in values) / len(values)
    std_dev = variance ** 0.5

    if std_dev == 0:
        return []

    threshold = mean + 2 * std_dev
    anomalies = []

    for node_id, score in centrality.items():
        if score > threshold:
            attrs = graph.nodes[node_id]
            anomalies.append({
                "id": node_id,
                "label": attrs.get("label", node_id),
                "type": attrs.get("type", "other"),
                "centrality": round(score, 4),
                "description": attrs.get("description", ""),
            })

    return sorted(anomalies, key=lambda x: x["centrality"], reverse=True)


def get_central_nodes(graph: nx.DiGraph, top_n: int = 10) -> list[dict]:
    """Get top N nodes by degree centrality."""
    if graph is None or len(graph.nodes) == 0:
        return []

    centrality = nx.degree_centrality(graph)
    sorted_nodes = sorted(centrality.items(), key=lambda x: x[1], reverse=True)

    result = []
    for node_id, score in sorted_nodes[:top_n]:
        attrs = graph.nodes[node_id]
        result.append({
            "id": node_id,
            "label": attrs.get("label", node_id),
            "type": attrs.get("type", "other"),
            "centrality": round(score, 4),
            "description": attrs.get("description", ""),
        })

    return result


def find_shortest_path(
    graph: nx.DiGraph, from_node: str, to_node: str
) -> Optional[dict]:
    """
    Find shortest path between two nodes.
    Returns path as list of node IDs and the edges along the path.
    """
    if graph is None:
        return None

    # Try both directions since it's a DiGraph
    try:
        path = nx.shortest_path(graph, source=from_node, target=to_node)
    except (nx.NetworkXNoPath, nx.NodeNotFound):
        # Try undirected version
        try:
            undirected = graph.to_undirected()
            path = nx.shortest_path(undirected, source=from_node, target=to_node)
        except (nx.NetworkXNoPath, nx.NodeNotFound):
            return None

    # Build path details
    path_nodes = []
    for node_id in path:
        attrs = graph.nodes.get(node_id, {})
        path_nodes.append({
            "id": node_id,
            "label": attrs.get("label", node_id),
            "type": attrs.get("type", "other"),
        })

    path_edges = []
    for i in range(len(path) - 1):
        u, v = path[i], path[i + 1]
        if graph.has_edge(u, v):
            attrs = graph.edges[u, v]
        elif graph.has_edge(v, u):
            attrs = graph.edges[v, u]
        else:
            attrs = {}
        path_edges.append({
            "source": u,
            "target": v,
            "relation": attrs.get("relation", "connected"),
            "weight": attrs.get("weight", 0.5),
        })

    return {
        "path": [n["id"] for n in path_nodes],
        "nodes": path_nodes,
        "edges": path_edges,
        "length": len(path) - 1,
    }

/* ========================================
   Neural Detective — API Client
   All fetch calls to the backend
   ======================================== */

import type {
  UploadResponse,
  GraphData,
  ChatResponse,
  PathResult,
  AnomalyResult,
  CentralNode,
} from '../types/graph';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Upload a file for entity extraction and graph building.
 */
export async function uploadFile(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_URL}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(err.detail || 'Upload failed');
  }

  return res.json();
}

/**
 * Get the full graph for a session.
 */
export async function getGraph(sessionId: string): Promise<GraphData> {
  const res = await fetch(`${API_URL}/graph/${sessionId}`);
  if (!res.ok) {
    throw new Error('Failed to fetch graph');
  }
  return res.json();
}

/**
 * Find shortest path between two nodes.
 */
export async function getPath(
  sessionId: string,
  fromNode: string,
  toNode: string
): Promise<PathResult> {
  const params = new URLSearchParams({ from_node: fromNode, to_node: toNode });
  const res = await fetch(`${API_URL}/graph/${sessionId}/path?${params}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'No path found' }));
    throw new Error(err.detail || 'No path found');
  }
  return res.json();
}

/**
 * Get top 10 most central nodes.
 */
export async function getCentral(
  sessionId: string
): Promise<{ central_nodes: CentralNode[] }> {
  const res = await fetch(`${API_URL}/graph/${sessionId}/central`);
  if (!res.ok) {
    throw new Error('Failed to fetch central nodes');
  }
  return res.json();
}

/**
 * Get anomaly nodes (centrality > 2σ from mean).
 */
export async function getAnomalies(
  sessionId: string
): Promise<AnomalyResult> {
  const res = await fetch(`${API_URL}/graph/${sessionId}/anomalies`);
  if (!res.ok) {
    throw new Error('Failed to fetch anomalies');
  }
  return res.json();
}

/**
 * Send a chat question and get RAG-powered answer.
 */
export async function sendChat(
  sessionId: string,
  question: string
): Promise<ChatResponse> {
  const res = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, question }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Chat failed' }));
    throw new Error(err.detail || 'Chat failed');
  }

  return res.json();
}

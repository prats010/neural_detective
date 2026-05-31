/* ========================================
   Neural Detective — TypeScript Types
   ======================================== */

export interface GraphNode {
  id: string;
  label: string;
  type: 'person' | 'skill' | 'company' | 'concept' | 'tool' | 'date' | 'location' | 'other';
  weight: number;
  description: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  relation: string;
  weight: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Force-graph requires nodes/links naming */
export interface ForceGraphData {
  nodes: ForceGraphNode[];
  links: ForceGraphLink[];
}

export interface ForceGraphNode extends GraphNode {
  x?: number;
  y?: number;
  z?: number;
  fx?: number;
  fy?: number;
  fz?: number;
  __threeObj?: any;
}

export interface ForceGraphLink extends GraphEdge {
  __lineObj?: any;
}

export interface UploadResponse {
  session_id: string;
  filename: string;
  node_count: number;
  edge_count: number;
  chunk_count: number;
  graph_json: GraphData;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
  related_nodes?: string[];
  timestamp: number;
}

export interface ChatResponse {
  answer: string;
  sources: string[];
  related_nodes: string[];
  chunks_used: number;
}

export interface PathResult {
  path: string[];
  nodes: { id: string; label: string; type: string }[];
  edges: { source: string; target: string; relation: string; weight: number }[];
  length: number;
}

export interface AnomalyResult {
  anomalies: {
    id: string;
    label: string;
    type: string;
    centrality: number;
    description: string;
  }[];
  count: number;
}

export interface CentralNode {
  id: string;
  label: string;
  type: string;
  centrality: number;
  description: string;
}

export interface UploadedFile {
  filename: string;
  session_id: string;
  node_count: number;
  edge_count: number;
  status: 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
}

/** Color map for node types */
export const NODE_COLORS: Record<GraphNode['type'], string> = {
  person: '#00e5ff',     /* Bright Cyan */
  skill: '#1de9b6',      /* Teal */
  company: '#7c4dff',    /* Deep Purple */
  concept: '#e040fb',    /* Magenta */
  tool: '#536dfe',       /* Indigo */
  date: '#cfd8dc',       /* Silver */
  location: '#ffe57f',   /* Pale Gold */
  other: '#78909c',      /* Steel Blue */
};

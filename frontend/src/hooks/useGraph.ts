/* ========================================
   useGraph — State management for knowledge graph
   ======================================== */

import { useState, useCallback } from 'react';
import type {
  GraphData,
  GraphNode,
  ForceGraphData,
  UploadedFile,
  PathResult,
} from '../types/graph';
import {
  uploadFile as apiUpload,
  getGraph,
  getPath,
  getAnomalies,
} from '../api/client';

export function useGraph() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [forceGraphData, setForceGraphData] = useState<ForceGraphData | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [highlightedPath, setHighlightedPath] = useState<PathResult | null>(null);
  const [highlightedNodes, setHighlightedNodes] = useState<Set<string>>(new Set());
  const [anomalyIds, setAnomalyIds] = useState<Set<string>>(new Set());
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  /** Convert backend GraphData to force-graph format */
  const toForceGraph = useCallback((data: GraphData): ForceGraphData => {
    return {
      nodes: data.nodes.map(n => ({ ...n })),
      links: data.edges.map(e => ({ ...e })),
    };
  }, []);

  /** Upload a file and update state */
  const uploadFile = useCallback(async (file: File) => {
    const fileEntry: UploadedFile = {
      filename: file.name,
      session_id: '',
      node_count: 0,
      edge_count: 0,
      status: 'uploading',
      progress: 0,
    };

    setFiles(prev => [...prev, fileEntry]);
    setIsUploading(true);
    setUploadProgress(10);

    try {
      setUploadProgress(30);
      fileEntry.status = 'processing';
      setFiles(prev => prev.map(f => f.filename === file.name ? { ...fileEntry } : f));

      setUploadProgress(50);
      const response = await apiUpload(file);

      setUploadProgress(90);
      const updatedFile: UploadedFile = {
        filename: response.filename,
        session_id: response.session_id,
        node_count: response.node_count,
        edge_count: response.edge_count,
        status: 'complete',
        progress: 100,
      };

      setFiles(prev => prev.map(f => f.filename === file.name ? updatedFile : f));
      setSessionId(response.session_id);
      setGraphData(response.graph_json);
      setForceGraphData(toForceGraph(response.graph_json));
      setUploadProgress(100);

      // Fetch anomalies
      try {
        const anomalyResult = await getAnomalies(response.session_id);
        setAnomalyIds(new Set(anomalyResult.anomalies.map(a => a.id)));
      } catch {
        // Non-critical
      }

      return response;
    } catch (err) {
      fileEntry.status = 'error';
      setFiles(prev => prev.map(f => f.filename === file.name ? { ...fileEntry, status: 'error' } : f));
      throw err;
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [toForceGraph]);

  /** Clear everything — reset to initial state */
  const clearAll = useCallback(() => {
    setSessionId(null);
    setGraphData(null);
    setForceGraphData(null);
    setSelectedNode(null);
    setHighlightedPath(null);
    setHighlightedNodes(new Set());
    setAnomalyIds(new Set());
    setFiles([]);
    setIsUploading(false);
    setUploadProgress(0);
  }, []);

  /** Remove a single file from the list */
  const removeFile = useCallback((filename: string) => {
    setFiles(prev => prev.filter(f => f.filename !== filename));
  }, []);

  /** Clear highlighted path only */
  const clearPath = useCallback(() => {
    setHighlightedPath(null);
    // Restore highlight to just the selected node's neighbors
    if (selectedNode && graphData) {
      const connected = new Set<string>([selectedNode.id]);
      graphData.edges.forEach(e => {
        if (e.source === selectedNode.id) connected.add(e.target);
        if (e.target === selectedNode.id) connected.add(e.source);
      });
      setHighlightedNodes(connected);
    } else {
      setHighlightedNodes(new Set());
    }
  }, [selectedNode, graphData]);

  /** Select a node */
  const selectNode = useCallback((node: GraphNode | null) => {
    setSelectedNode(node);
    setHighlightedPath(null);

    if (node && graphData) {
      // Highlight connected nodes
      const connected = new Set<string>([node.id]);
      graphData.edges.forEach(e => {
        if (e.source === node.id) connected.add(e.target);
        if (e.target === node.id) connected.add(e.source);
      });
      setHighlightedNodes(connected);
    } else {
      setHighlightedNodes(new Set());
    }
  }, [graphData]);

  /** Find path between two nodes */
  const findPath = useCallback(async (fromNode: string, toNode: string) => {
    if (!sessionId) return null;
    try {
      const result = await getPath(sessionId, fromNode, toNode);
      setHighlightedPath(result);
      setHighlightedNodes(new Set(result.path));
      return result;
    } catch {
      setHighlightedPath(null);
      return null;
    }
  }, [sessionId]);

  /** Refresh graph data */
  const refreshGraph = useCallback(async () => {
    if (!sessionId) return;
    try {
      const data = await getGraph(sessionId);
      setGraphData(data);
      setForceGraphData(toForceGraph(data));
    } catch {
      // Silently fail
    }
  }, [sessionId, toForceGraph]);

  return {
    // State
    sessionId,
    graphData,
    forceGraphData,
    selectedNode,
    highlightedPath,
    highlightedNodes,
    anomalyIds,
    files,
    isUploading,
    uploadProgress,
    // Actions
    uploadFile,
    selectNode,
    findPath,
    refreshGraph,
    clearAll,
    clearPath,
    removeFile,
  };
}

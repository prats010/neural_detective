import React from 'react';
import { TopBar } from './components/TopBar';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { GraphCanvas } from './components/GraphCanvas';
import { useGraph } from './hooks/useGraph';
import { useChat } from './hooks/useChat';
import type { GraphNode } from './types/graph';

export default function App() {
  const graph = useGraph();
  const chat = useChat();

  const handleNodeClick = (node: GraphNode) => {
    // ForceGraph passes the internal node object, we cast it
    graph.selectNode(node);
  };

  const handleFindPath = async (fromNode: string, toNode: string) => {
    return await graph.findPath(fromNode, toNode);
  };

  const handleSendChat = async (question: string) => {
    if (!graph.sessionId) return;
    return await chat.send(graph.sessionId, question);
  };

  // Convert Sets to proper Sets for GraphCanvas if they are not already
  const highlightedPathNodes = graph.highlightedPath 
    ? new Set(graph.highlightedPath.path) 
    : new Set<string>();

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-bg text-text-primary">
      <TopBar 
        nodeCount={graph.graphData?.nodes.length || 0}
        edgeCount={graph.graphData?.edges.length || 0}
        anomalyCount={graph.anomalyIds.size}
        sessionId={graph.sessionId}
      />
      
      <div className="flex flex-1 overflow-hidden relative">
        <LeftPanel 
          files={graph.files}
          onUpload={graph.uploadFile}
          isUploading={graph.isUploading}
          uploadProgress={graph.uploadProgress}
          onClear={graph.clearAll}
          onRemoveFile={graph.removeFile}
        />
        
        <GraphCanvas 
          data={graph.forceGraphData}
          onNodeClick={handleNodeClick}
          selectedNode={graph.selectedNode}
          highlightedNodes={graph.highlightedNodes}
          highlightedPath={highlightedPathNodes}
          anomalyIds={graph.anomalyIds}
        />
        
        <RightPanel 
          selectedNode={graph.selectedNode}
          highlightedPath={graph.highlightedPath}
          onFindPath={handleFindPath}
          onClearPath={graph.clearPath}
          messages={chat.messages}
          isChatLoading={chat.isLoading}
          onSendChat={handleSendChat}
          sessionId={graph.sessionId}
          allNodes={graph.graphData?.nodes || []}
        />
      </div>
    </div>
  );
}

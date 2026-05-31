import React from 'react';
import { EntityInspector } from './EntityInspector';
import { ChatInterface } from './ChatInterface';
import type { GraphNode, PathResult, ChatMessage } from '../types/graph';

interface RightPanelProps {
  selectedNode: GraphNode | null;
  highlightedPath: PathResult | null;
  onFindPath: (fromNode: string, toNode: string) => Promise<any>;
  onClearPath: () => void;
  messages: ChatMessage[];
  isChatLoading: boolean;
  onSendChat: (question: string) => Promise<any>;
  sessionId: string | null;
  allNodes: GraphNode[];
}

export function RightPanel(props: RightPanelProps) {
  return (
    <div className="w-[320px] h-full border-l border-border bg-panel flex flex-col z-10 animate-slide-in-right">
      <EntityInspector 
        selectedNode={props.selectedNode} 
        highlightedPath={props.highlightedPath}
        onFindPath={props.onFindPath}
        onClearPath={props.onClearPath}
        allNodes={props.allNodes}
      />
      <ChatInterface 
        messages={props.messages}
        isLoading={props.isChatLoading}
        onSend={props.onSendChat}
        sessionId={props.sessionId}
      />
    </div>
  );
}

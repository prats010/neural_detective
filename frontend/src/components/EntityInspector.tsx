import React, { useState } from 'react';
import type { GraphNode, PathResult } from '../types/graph';
import { NODE_COLORS } from '../types/graph';

interface EntityInspectorProps {
  selectedNode: GraphNode | null;
  highlightedPath: PathResult | null;
  onFindPath: (fromNode: string, toNode: string) => Promise<any>;
  onClearPath: () => void;
  allNodes: GraphNode[];
}

export function EntityInspector({ selectedNode, highlightedPath, onFindPath, onClearPath, allNodes }: EntityInspectorProps) {
  const [targetNode, setTargetNode] = useState('');
  const [isFindingPath, setIsFindingPath] = useState(false);
  const [pathError, setPathError] = useState('');

  const handleFindPath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNode || !targetNode.trim()) return;
    
    setIsFindingPath(true);
    setPathError('');
    try {
      const result = await onFindPath(selectedNode.id, targetNode.trim());
      if (!result) {
        setPathError('No path found');
      }
    } catch (err) {
      setPathError('Path finding failed');
    } finally {
      setIsFindingPath(false);
    }
  };

  if (!selectedNode) {
    return (
      <div className="h-1/2 border-b border-border p-4 flex flex-col justify-center items-center relative overflow-hidden">
        {/* Blurred placeholder content */}
        <div className="absolute inset-0 p-6 opacity-10 pointer-events-none filter blur-sm">
          <div className="h-6 w-3/4 bg-text-primary rounded mb-4"></div>
          <div className="h-4 w-1/4 bg-accent rounded mb-6"></div>
          <div className="space-y-2">
            <div className="h-3 w-full bg-text-muted rounded"></div>
            <div className="h-3 w-5/6 bg-text-muted rounded"></div>
            <div className="h-3 w-4/6 bg-text-muted rounded"></div>
          </div>
        </div>
        
        <div className="z-10 text-center">
          <div className="text-2xl mb-2 text-text-muted opacity-50">⌖</div>
          <h3 className="text-xs font-mono font-medium text-text-secondary tracking-widest">
            SELECT A NODE TO INVESTIGATE
          </h3>
        </div>
      </div>
    );
  }

  const nodeColor = NODE_COLORS[selectedNode.type] || NODE_COLORS.other;

  return (
    <div className="h-1/2 border-b border-border p-4 flex flex-col custom-scrollbar overflow-y-auto bg-surface animate-fade-in relative">
      {/* Node Header */}
      <div className="mb-4">
        <h2 className="text-xl font-heading font-bold text-text-primary mb-2 break-words leading-tight" style={{ color: nodeColor, textShadow: `0 0 10px ${nodeColor}40` }}>
          {selectedNode.label.toUpperCase()}
        </h2>
        <div className="flex items-center gap-2 mb-3">
          <span className={`nd-badge nd-badge-${selectedNode.type}`}>
            {selectedNode.type}
          </span>
          <span className="text-[10px] text-text-muted font-mono">
            W: {selectedNode.weight.toFixed(3)}
          </span>
        </div>
        <p className="text-xs font-mono text-text-secondary leading-relaxed">
          {selectedNode.description || 'No description available for this entity.'}
        </p>
      </div>

      {/* Path Finding */}
      <div className="mt-4 pt-4 border-t border-border/50">
        <h3 className="text-[10px] text-text-muted uppercase tracking-widest mb-2">Find Connections</h3>
        <form onSubmit={handleFindPath} className="flex gap-2 mb-2">
          <input
            type="text"
            list="node-suggestions"
            placeholder="Target Node ID..."
            value={targetNode}
            onChange={(e) => setTargetNode(e.target.value)}
            className="nd-input flex-1"
            disabled={isFindingPath}
          />
          <datalist id="node-suggestions">
            {allNodes.filter(n => n.id !== selectedNode.id).map(n => (
              <option key={n.id} value={n.id}>{n.label}</option>
            ))}
          </datalist>
          <button 
            type="submit" 
            className="nd-btn-primary"
            disabled={isFindingPath || !targetNode.trim()}
          >
            {isFindingPath ? '...' : 'PATH'}
          </button>
        </form>
        {pathError && <div className="text-[10px] text-danger font-mono">{pathError}</div>}
        
        {highlightedPath && (
          <div className="mt-3 p-3 bg-bg border border-border rounded text-xs font-mono animate-slide-up">
            <div className="flex justify-between items-center mb-2">
              <div className="text-accent">Path found (length: {highlightedPath.length})</div>
              <button
                onClick={onClearPath}
                className="text-[9px] text-danger/70 hover:text-danger transition-colors uppercase tracking-wider"
                title="Clear highlighted path"
              >
                ✕ CLEAR
              </button>
            </div>
            <div className="space-y-1">
              {highlightedPath.path.map((n, i) => (
                <div key={i} className="flex items-center gap-2 text-text-secondary">
                  {i > 0 && <span className="text-text-muted">↓</span>}
                  <span className={n === selectedNode.id || n === targetNode ? "text-text-primary" : ""}>{n}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

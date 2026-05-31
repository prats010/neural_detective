import React from 'react';

interface TopBarProps {
  nodeCount: number;
  edgeCount: number;
  anomalyCount: number;
  sessionId: string | null;
}

export function TopBar({ nodeCount, edgeCount, anomalyCount, sessionId }: TopBarProps) {
  return (
    <div className="h-12 w-full bg-panel border-b border-border flex items-center justify-between px-4 z-10 relative">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-accent/10 border border-accent/30 rounded flex items-center justify-center nd-glow">
          <span className="font-heading font-bold text-accent">ND</span>
        </div>
        <h1 className="font-heading font-semibold text-text-primary tracking-widest text-sm">
          NEURAL DETECTIVE
        </h1>
        <div className="h-4 w-px bg-border mx-2"></div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-text-muted">
            NODES: <span className="text-accent">{nodeCount}</span>
          </span>
          <span className="text-text-muted">
            EDGES: <span className="text-accent-secondary">{edgeCount}</span>
          </span>
          <span className="text-text-muted flex items-center gap-2">
            ANOMALIES: 
            <span className={anomalyCount > 0 ? "text-danger animate-pulse" : "text-text-muted"}>
              {anomalyCount}
            </span>
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-3 text-xs font-mono">
        <span className="text-text-muted">SESSION:</span>
        {sessionId ? (
          <span className="text-success bg-success/10 px-2 py-0.5 rounded border border-success/20">
            {sessionId}
          </span>
        ) : (
          <span className="text-text-muted bg-white/5 px-2 py-0.5 rounded border border-white/10">
            NONE
          </span>
        )}
      </div>
    </div>
  );
}

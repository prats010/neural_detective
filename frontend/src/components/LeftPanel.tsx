import React, { useCallback, useRef } from 'react';
import type { UploadedFile } from '../types/graph';

interface LeftPanelProps {
  files: UploadedFile[];
  onUpload: (file: File) => Promise<any>;
  isUploading: boolean;
  uploadProgress: number;
  onClear: () => void;
  onRemoveFile: (filename: string) => void;
}

export function LeftPanel({ files, onUpload, isUploading, uploadProgress, onClear, onRemoveFile }: LeftPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await onUpload(file);
      } catch (err) {
        console.error('Upload failed', err);
      }
    }
    // Reset input so the same file can be uploaded again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && !isUploading) {
      try {
        await onUpload(file);
      } catch (err) {
        console.error('Upload failed', err);
      }
    }
  }, [onUpload, isUploading]);

  return (
    <div className="w-[280px] h-full bg-panel border-r border-border flex flex-col z-10 animate-slide-in-left">
      <div className="p-4 border-b border-border">
        <h2 className="text-text-muted text-xs font-semibold mb-4 tracking-widest">DATA INGESTION</h2>
        
        <div 
          className={`border-2 border-dashed border-border rounded-lg p-6 text-center transition-all duration-200 ${
            isUploading ? 'opacity-50 pointer-events-none' : 'hover:border-accent hover:bg-accent/5 cursor-pointer'
          }`}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange}
            accept=".pdf,.py,.js,.ts,.csv,.txt,.md"
          />
          <div className="text-2xl mb-2 text-text-muted">⇪</div>
          <div className="text-xs text-text-secondary font-mono mb-2">
            DRAG & DROP OR CLICK
          </div>
          <div className="text-[10px] text-text-muted font-mono">
            PDF, PY, JS, TS, CSV, TXT, MD
          </div>
        </div>

        {isUploading && (
          <div className="mt-4">
            <div className="flex justify-between text-[10px] mb-1 font-mono text-accent">
              <span className="nd-loading-dots">EXTRACTING ENTITIES<span>.</span><span>.</span><span>.</span></span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-bg h-1 rounded overflow-hidden">
              <div 
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        <h3 className="text-[10px] text-text-muted uppercase tracking-widest mb-3 flex justify-between items-center">
          <span>Ingested Sources</span>
          {files.length > 0 && (
            <button
              onClick={onClear}
              className="text-[9px] text-danger/70 hover:text-danger transition-colors uppercase tracking-wider"
              title="Clear all sources and reset graph"
            >
              ✕ CLEAR ALL
            </button>
          )}
        </h3>
        <div className="space-y-3">
          {files.length === 0 && !isUploading && (
            <div className="text-xs text-text-muted text-center py-8 italic opacity-50">
              No sources ingested yet.
            </div>
          )}
          {files.map((f, i) => (
            <div key={i} className="bg-bg border border-border rounded p-3 text-xs font-mono group hover:border-accent/50 transition-colors relative">
              <div className="flex justify-between items-start mb-2">
                <div className="truncate pr-6 text-text-primary group-hover:text-accent transition-colors" title={f.filename}>
                  {f.filename}
                </div>
                <div className="flex items-center gap-1.5">
                  <div className={`px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider
                    ${f.status === 'complete' ? 'bg-success/10 text-success border border-success/20' : 
                      f.status === 'error' ? 'bg-danger/10 text-danger border border-danger/20' : 
                      'bg-accent/10 text-accent border border-accent/20 animate-pulse'}`}>
                    {f.status}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); onRemoveFile(f.filename); }}
                    className="text-text-muted hover:text-danger transition-colors text-sm leading-none opacity-0 group-hover:opacity-100"
                    title={`Remove ${f.filename}`}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="flex justify-between text-text-muted text-[10px]">
                <span>NODES: {f.status === 'complete' ? f.node_count : '-'}</span>
                <span>EDGES: {f.status === 'complete' ? f.edge_count : '-'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

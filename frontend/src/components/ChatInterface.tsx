import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types/graph';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSend: (question: string) => Promise<any>;
  sessionId: string | null;
}

export function ChatInterface({ messages, isLoading, onSend, sessionId }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !sessionId) return;

    const question = input.trim();
    setInput('');
    await onSend(question);
  };

  return (
    <div className="h-1/2 flex flex-col bg-panel">
      <div className="px-4 py-3 border-b border-border bg-surface">
        <h3 className="text-[10px] text-accent uppercase tracking-widest font-mono">
          QUERY THE GRAPH
        </h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-xs text-text-muted italic opacity-50 font-mono text-center px-4">
            Ask questions about the extracted knowledge graph and documents.
          </div>
        )}
        
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-slide-up`}
          >
            <div 
              className={`max-w-[90%] p-3 text-xs font-mono rounded-lg border ${
                msg.role === 'user' 
                  ? 'bg-accent/10 border-accent/30 text-accent rounded-tr-none' 
                  : 'bg-surface border-border text-text-primary rounded-tl-none whitespace-pre-wrap'
              }`}
            >
              {msg.content}
            </div>
            
            {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2 ml-1">
                {msg.sources.map((src, i) => (
                  <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 bg-bg border border-border text-text-muted rounded" title={src}>
                    SRC: {src.substring(0, 12)}...
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        
        {isLoading && (
          <div className="flex items-start animate-slide-up">
            <div className="max-w-[90%] p-3 text-xs font-mono rounded-lg border bg-surface border-border text-text-primary rounded-tl-none">
              <span className="nd-loading-dots">ANALYZING GRAPH<span>.</span><span>.</span><span>.</span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-border bg-surface">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={sessionId ? "Ask about entities, relations..." : "Upload a file first..."}
            className="nd-input w-full border-b border-transparent focus:border-b-accent bg-bg/50 px-3 py-2 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none transition-colors"
            disabled={!sessionId || isLoading}
          />
          <button 
            type="submit" 
            className="w-full nd-btn-primary flex justify-between items-center bg-accent/5 hover:bg-accent/10 border border-accent/20 hover:border-accent/40 text-accent font-mono text-[10px] tracking-widest px-3 py-2 transition-all disabled:opacity-50 disabled:pointer-events-none"
            disabled={!sessionId || isLoading || !input.trim()}
          >
            <span>TRANSMIT</span>
            <span>→</span>
          </button>
        </form>
      </div>
    </div>
  );
}

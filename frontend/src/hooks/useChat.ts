/* ========================================
   useChat — Chat state management
   ======================================== */

import { useState, useCallback } from 'react';
import type { ChatMessage } from '../types/graph';
import { sendChat } from '../api/client';

let messageCounter = 0;

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  /** Send a message and get AI response */
  const send = useCallback(async (sessionId: string, question: string) => {
    if (!question.trim() || isLoading) return;

    // Add user message
    const userMsg: ChatMessage = {
      id: `msg_${++messageCounter}`,
      role: 'user',
      content: question,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await sendChat(sessionId, question);

      const aiMsg: ChatMessage = {
        id: `msg_${++messageCounter}`,
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
        related_nodes: response.related_nodes,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, aiMsg]);

      return response;
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `msg_${++messageCounter}`,
        role: 'assistant',
        content: `Error: ${err instanceof Error ? err.message : 'Failed to get response'}`,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMsg]);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);

  /** Clear chat history */
  const clear = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isLoading,
    send,
    clear,
  };
}

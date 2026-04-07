'use client';

import React, { useState, useRef, useEffect } from 'react';

interface ChatPageProps {
  messages: { role: 'user' | 'assistant'; content: string }[];
  onSend: (message: string) => void;
  subject: string;
  userName: string;
  onComplete: () => void;
  pageNumber: number;
}

export function ChatPage({ messages, onSend, subject, userName, onComplete, pageNumber }: ChatPageProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const msg = input.trim();
    setInput('');
    setIsLoading(true);
    await onSend(msg);
    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <div className="page-decoration">&#10087;</div>
      <div className="page-title">Expert Consultation</div>
      <div className="page-subtitle">
        Chat with your AI specialist in {subject}
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-message assistant">
            Hello {userName}! I am your AI expert in <strong>{subject}</strong>. 
            Based on your profile, I am ready to help you on your learning journey. 
            What would you like to know?
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.role}`}>
            {msg.content}
          </div>
        ))}
        {isLoading && (
          <div className="chat-message assistant">
            <span className="spinner" />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask your expert anything..."
          disabled={isLoading}
        />
        <button onClick={handleSend} disabled={isLoading || !input.trim()}>
          Send
        </button>
      </div>

      {messages.length >= 2 && (
        <button
          className="btn-next"
          onClick={onComplete}
          style={{ marginTop: '10px', fontSize: '0.8rem' }}
        >
          Complete Journey &rarr;
        </button>
      )}
      <span className="page-number right">{pageNumber}</span>
    </>
  );
}

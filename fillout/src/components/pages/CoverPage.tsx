'use client';

import React from 'react';

interface CoverPageProps {
  opened: boolean;
  onOpen: () => void;
}

export function CoverPage({ opened, onOpen }: CoverPageProps) {
  return (
    <div
      className={`book-cover-front ${opened ? 'opened' : ''}`}
      onClick={!opened ? onOpen : undefined}
    >
      <div className="cover-front-face">
        <div style={{ 
          border: '2px solid var(--gold)', 
          padding: '40px 30px', 
          borderRadius: '4px',
          textAlign: 'center',
          position: 'relative'
        }}>
          <div style={{ 
            position: 'absolute', 
            top: '-12px', 
            left: '50%', 
            transform: 'translateX(-50%)',
            background: 'var(--cover-color)',
            padding: '0 12px',
            fontSize: '0.7rem',
            letterSpacing: '3px',
            textTransform: 'uppercase'
          }}>
            Interactive
          </div>
          <h1 style={{ 
            fontSize: '2rem', 
            fontWeight: 'bold', 
            marginBottom: '8px',
            fontFamily: 'Georgia, serif'
          }}>
            FILLOUT
          </h1>
          <div style={{ 
            width: '60px', 
            height: '2px', 
            background: 'var(--gold)', 
            margin: '12px auto' 
          }} />
          <p style={{ 
            fontSize: '0.85rem', 
            opacity: 0.8, 
            marginBottom: '16px',
            fontStyle: 'italic'
          }}>
            Your AI-Powered<br />Expert Journey
          </p>
          <div style={{
            fontSize: '0.7rem',
            opacity: 0.6,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            marginTop: '20px'
          }}>
            Click to Open
          </div>
        </div>
        <div style={{
          position: 'absolute',
          bottom: '20px',
          fontSize: '0.65rem',
          opacity: 0.5,
          letterSpacing: '1px'
        }}>
          Powered by Cerebras AI
        </div>
      </div>
      <div className="cover-back-face">
        <div style={{ textAlign: 'center', paddingTop: '30px' }}>
          <p style={{ color: '#999', fontSize: '0.8rem', fontStyle: 'italic' }}>
            &ldquo;Every expert was once a beginner.&rdquo;
          </p>
          <p style={{ color: '#bbb', fontSize: '0.7rem', marginTop: '8px' }}>
            - Helen Hayes
          </p>
        </div>
      </div>
    </div>
  );
}

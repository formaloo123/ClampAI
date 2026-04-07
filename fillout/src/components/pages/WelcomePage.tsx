'use client';

import React from 'react';

interface WelcomePageProps {
  onNext: () => void;
}

export function WelcomePage({ onNext }: WelcomePageProps) {
  return (
    <>
      <div className="page-decoration">&#10087;</div>
      <div className="page-title">Welcome to Your Journey</div>
      <div className="page-subtitle">A personalized path to expertise awaits you</div>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ 
          padding: '16px', 
          background: 'rgba(49,130,206,0.05)', 
          borderRadius: '8px',
          borderLeft: '3px solid var(--accent)',
          fontSize: '0.85rem',
          color: '#4a5568',
          lineHeight: '1.6'
        }}>
          <strong>How this works:</strong>
          <ol style={{ margin: '8px 0 0 16px', padding: 0 }}>
            <li style={{ marginBottom: '6px' }}>Fill out each page with your information</li>
            <li style={{ marginBottom: '6px' }}>Each new page adapts to your previous answers</li>
            <li style={{ marginBottom: '6px' }}>Chat with an AI expert in your chosen field</li>
            <li>Receive a personalized learning summary</li>
          </ol>
        </div>

        <div style={{
          padding: '16px',
          background: 'rgba(212, 168, 83, 0.08)',
          borderRadius: '8px',
          borderLeft: '3px solid var(--gold)',
          fontSize: '0.85rem',
          color: '#4a5568',
          lineHeight: '1.6'
        }}>
          <strong>What you will get:</strong>
          <ul style={{ margin: '8px 0 0 16px', padding: 0, listStyle: 'disc' }}>
            <li style={{ marginBottom: '4px' }}>Personalized onboarding experience</li>
            <li style={{ marginBottom: '4px' }}>AI-powered expert consultation</li>
            <li style={{ marginBottom: '4px' }}>Tailored recommendations</li>
            <li>Your unique learning profile</li>
          </ul>
        </div>
      </div>

      <button className="btn-next" onClick={onNext}>
        Begin Your Journey &rarr;
      </button>
      <span className="page-number right">1</span>
    </>
  );
}

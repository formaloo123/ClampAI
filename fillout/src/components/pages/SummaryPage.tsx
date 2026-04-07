'use client';

import React from 'react';
import type { FormData } from '../Flipbook';

interface SummaryPageProps {
  formData: FormData;
  subject: string;
  userName: string;
  pageNumber: number;
}

export function SummaryPage({ formData, subject, userName, pageNumber }: SummaryPageProps) {
  return (
    <>
      <div className="page-decoration">&#10087;</div>
      <div className="page-title">Journey Complete</div>
      <div className="page-subtitle">
        Congratulations, {userName}!
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{
          padding: '16px',
          background: 'rgba(49,130,206,0.05)',
          borderRadius: '8px',
          marginBottom: '16px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🎓</div>
          <p style={{ fontSize: '0.9rem', color: '#2d3748', fontWeight: 'bold' }}>
            Your Expert Profile in {subject}
          </p>
        </div>

        <div style={{ fontSize: '0.85rem', color: '#4a5568' }}>
          {Object.entries(formData).map(([key, value]) => (
            <div key={key} style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderBottom: '1px solid #eee'
            }}>
              <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                {key.replace(/_/g, ' ')}
              </span>
              <span style={{ color: 'var(--accent)', textAlign: 'right', maxWidth: '55%' }}>
                {value}
              </span>
            </div>
          ))}
        </div>

        <div style={{
          marginTop: '16px',
          padding: '16px',
          background: 'rgba(212,168,83,0.08)',
          borderRadius: '8px',
          borderLeft: '3px solid var(--gold)',
          fontSize: '0.8rem',
          color: '#4a5568',
          lineHeight: '1.6'
        }}>
          <strong>Next Steps:</strong>
          <ul style={{ margin: '8px 0 0 16px', padding: 0, listStyle: 'disc' }}>
            <li>Review your personalized profile above</li>
            <li>Return anytime to chat with your AI expert</li>
            <li>Start applying insights to your learning journey</li>
          </ul>
        </div>
      </div>

      <div style={{
        textAlign: 'center',
        marginTop: '12px',
        fontSize: '0.75rem',
        color: '#999',
        fontStyle: 'italic'
      }}>
        Thank you for completing the Fillout journey
      </div>
      <span className="page-number right">{pageNumber}</span>
    </>
  );
}

'use client';

import React from 'react';
import type { StepConfig, FormData } from '../Flipbook';

interface FormPageProps {
  step: StepConfig;
  formData: FormData;
  onUpdate: (field: string, value: string) => void;
  onComplete: () => void;
  isGenerating: boolean;
  pageNumber: number;
}

export function FormPage({ step, formData, onUpdate, onComplete, isGenerating, pageNumber }: FormPageProps) {
  const allRequiredFilled = step.fields
    .filter(f => f.required)
    .every(f => formData[f.id]?.trim());

  return (
    <>
      <div className="page-decoration">&#10087;</div>
      <div className="page-title">{step.title}</div>
      <div className="page-subtitle">{step.subtitle}</div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {step.fields.map(field => (
          <div className="form-group" key={field.id}>
            <label htmlFor={field.id}>{field.label}</label>

            {field.type === 'text' && (
              <input
                id={field.id}
                type="text"
                placeholder={field.placeholder}
                value={formData[field.id] || ''}
                onChange={e => onUpdate(field.id, e.target.value)}
              />
            )}

            {field.type === 'select' && (
              <select
                id={field.id}
                value={formData[field.id] || ''}
                onChange={e => onUpdate(field.id, e.target.value)}
              >
                <option value="">Select an option...</option>
                {field.options?.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}

            {field.type === 'textarea' && (
              <textarea
                id={field.id}
                placeholder={field.placeholder}
                value={formData[field.id] || ''}
                onChange={e => onUpdate(field.id, e.target.value)}
              />
            )}

            {field.type === 'options' && (
              <div className="option-cards">
                {field.options?.map(opt => (
                  <div
                    key={opt}
                    className={`option-card ${formData[field.id] === opt ? 'selected' : ''}`}
                    onClick={() => onUpdate(field.id, opt)}
                  >
                    {opt}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        className="btn-next"
        onClick={onComplete}
        disabled={!allRequiredFilled || isGenerating}
      >
        {isGenerating ? (
          <>
            <span className="spinner" style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Preparing next page...
          </>
        ) : (
          <>Continue &rarr;</>
        )}
      </button>
      <span className="page-number right">{pageNumber}</span>
    </>
  );
}

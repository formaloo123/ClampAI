'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { CoverPage } from './pages/CoverPage';
import { WelcomePage } from './pages/WelcomePage';
import { FormPage } from './pages/FormPage';
import { ChatPage } from './pages/ChatPage';
import { SummaryPage } from './pages/SummaryPage';

export interface FormData {
  [key: string]: string;
}

export interface StepConfig {
  id: string;
  title: string;
  subtitle: string;
  fields: FieldConfig[];
  nextStepHint: string;
}

export interface FieldConfig {
  id: string;
  type: 'text' | 'select' | 'textarea' | 'options';
  label: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

const INITIAL_STEPS: StepConfig[] = [
  {
    id: 'step-1',
    title: 'Welcome, Explorer',
    subtitle: 'Let us begin by getting to know you',
    fields: [
      { id: 'name', type: 'text', label: 'What is your name?', placeholder: 'Enter your full name', required: true },
      { id: 'role', type: 'select', label: 'What best describes your role?', options: ['Student', 'Professional', 'Researcher', 'Hobbyist', 'Entrepreneur'], required: true },
    ],
    nextStepHint: 'Ask about their area of interest',
  },
  {
    id: 'step-2',
    title: 'Your Area of Interest',
    subtitle: 'What subject would you like to master?',
    fields: [
      { id: 'subject', type: 'text', label: 'What subject fascinates you most?', placeholder: 'e.g., Machine Learning, Philosophy, Cooking...', required: true },
      { id: 'experience', type: 'options', label: 'Your current experience level:', options: ['Complete Beginner', 'Some Knowledge', 'Intermediate', 'Advanced'], required: true },
    ],
    nextStepHint: 'Explore their specific goals within the chosen subject',
  },
];

export default function Flipbook() {
  const [coverOpened, setCoverOpened] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [formData, setFormData] = useState<FormData>({});
  const [steps, setSteps] = useState<StepConfig[]>(INITIAL_STEPS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [journeyComplete, setJourneyComplete] = useState(false);
  const totalFormPages = steps.length;
  // welcome(0) + form pages + chat page + summary page
  const totalPages = 1 + totalFormPages + 1 + (journeyComplete ? 1 : 0);
  const flipSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Create a subtle flip sound using Web Audio API
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      flipSoundRef.current = null; // We'll use audioCtx directly
      const playFlip = () => {
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.1);
      };
      (window as unknown as { playFlipSound: () => void }).playFlipSound = playFlip;
    } catch {
      // Audio not available
    }
  }, []);

  const playFlip = useCallback(() => {
    try {
      (window as unknown as { playFlipSound: () => void }).playFlipSound?.();
    } catch {
      // ignore
    }
  }, []);

  const openCover = useCallback(() => {
    setCoverOpened(true);
    playFlip();
  }, [playFlip]);

  const goToPage = useCallback((page: number) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
      playFlip();
    }
  }, [totalPages, playFlip]);

  const nextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const prevPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const updateFormData = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const generateNextStep = useCallback(async (currentStepIndex: number) => {
    if (currentStepIndex >= steps.length - 1 && !isGenerating) {
      setIsGenerating(true);
      try {
        const context = Object.entries(formData)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n');

        const currentStep = steps[currentStepIndex];
        const prompt = `The user has completed these onboarding steps so far:\n${context}\n\nThe previous step hint was: "${currentStep.nextStepHint}"\n\nGenerate the next onboarding step. This is step ${currentStepIndex + 2} of the journey. Make it progressively more specific to their chosen subject "${formData.subject || 'their interest'}". The user's experience level is "${formData.experience || 'unknown'}".`;

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: prompt }],
            mode: 'generate_steps',
          }),
        });

        if (response.ok) {
          const data = await response.json();
          try {
            const jsonStr = data.message.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            const newStep = JSON.parse(jsonStr) as StepConfig;
            newStep.id = `step-${steps.length + 1}`;
            setSteps(prev => [...prev, newStep]);
          } catch {
            // Fallback step if JSON parsing fails
            const fallbackStep: StepConfig = {
              id: `step-${steps.length + 1}`,
              title: 'Deepening Your Journey',
              subtitle: `Let's explore ${formData.subject || 'your interest'} further`,
              fields: [
                { id: `goal_${steps.length}`, type: 'textarea', label: 'What specific goal do you want to achieve?', placeholder: 'Describe your main objective...', required: true },
                { id: `timeline_${steps.length}`, type: 'options', label: 'Your preferred learning timeline:', options: ['1 month', '3 months', '6 months', '1 year'], required: true },
              ],
              nextStepHint: 'Create a personalized learning plan',
            };
            setSteps(prev => [...prev, fallbackStep]);
          }
        }
      } catch (error) {
        console.error('Error generating step:', error);
      } finally {
        setIsGenerating(false);
      }
    }
  }, [steps, formData, isGenerating]);

  const handleStepComplete = useCallback(async (stepIndex: number) => {
    // If we've done at least 3 form steps and user completes the latest, move to chat
    if (stepIndex >= 2) {
      // After 3+ form steps, go to the chat page
      nextPage();
      return;
    }
    // Generate next dynamic step
    await generateNextStep(stepIndex);
    nextPage();
  }, [generateNextStep, nextPage]);

  const sendChatMessage = useCallback(async (message: string) => {
    const newUserMsg = { role: 'user' as const, content: message };
    setChatMessages(prev => [...prev, newUserMsg]);

    const context = Object.entries(formData)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: `User profile:\n${context}\n\nSubject of expertise: ${formData.subject || 'General'}` },
            ...chatMessages.map(m => ({ role: m.role, content: m.content })),
            newUserMsg,
          ],
          mode: 'expert',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setChatMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
      }
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'I apologize, I encountered an error. Please try again.' }]);
    }
  }, [formData, chatMessages]);

  const completeJourney = useCallback(() => {
    setJourneyComplete(true);
    nextPage();
  }, [nextPage]);

  const progress = coverOpened ? ((currentPage + 1) / totalPages) * 100 : 0;

  // Determine what's on the left page
  const renderLeftPage = () => {
    if (!coverOpened) return null;
    if (currentPage === 0) {
      return (
        <div className="left-page">
          <div style={{ textAlign: 'center', paddingTop: '40px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📖</div>
            <h2 style={{ color: 'var(--cover-color)', fontSize: '1.2rem', marginBottom: '12px' }}>Your Learning Journey</h2>
            <p style={{ color: '#666', fontSize: '0.85rem', lineHeight: '1.6' }}>
              This interactive book will guide you through a personalized onboarding experience.
              Each page adapts to your responses, creating a unique path just for you.
            </p>
            <div style={{ marginTop: '24px', padding: '16px', background: 'rgba(49,130,206,0.05)', borderRadius: '8px', border: '1px solid rgba(49,130,206,0.1)' }}>
              <p style={{ fontSize: '0.8rem', color: '#4a5568', fontStyle: 'italic' }}>
                &ldquo;The beautiful thing about learning is that nobody can take it away from you.&rdquo;
              </p>
              <p style={{ fontSize: '0.75rem', color: '#999', marginTop: '8px' }}>- B.B. King</p>
            </div>
          </div>
          <span className="page-number left">i</span>
        </div>
      );
    }

    const formPageIndex = currentPage - 1;
    if (formPageIndex < totalFormPages && formPageIndex > 0) {
      const prevStep = steps[formPageIndex - 1];
      return (
        <div className="left-page">
          <div style={{ opacity: 0.7 }}>
            <div className="page-title" style={{ fontSize: '1rem' }}>{prevStep?.title}</div>
            <div style={{ fontSize: '0.8rem', color: '#666' }}>
              {prevStep?.fields.map(f => (
                <div key={f.id} style={{ marginBottom: '8px' }}>
                  <strong>{f.label}</strong><br />
                  <span style={{ color: 'var(--accent)' }}>{formData[f.id] || '—'}</span>
                </div>
              ))}
            </div>
          </div>
          <span className="page-number left">{currentPage}</span>
        </div>
      );
    }

    // For chat/summary pages, show a summary of all answers
    return (
      <div className="left-page">
        <div className="page-title" style={{ fontSize: '1rem' }}>Your Profile</div>
        <div style={{ fontSize: '0.8rem', color: '#666' }}>
          {Object.entries(formData).map(([key, value]) => (
            <div key={key} style={{ marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid #eee' }}>
              <strong style={{ textTransform: 'capitalize' }}>{key.replace(/_/g, ' ')}:</strong>{' '}
              <span style={{ color: 'var(--accent)' }}>{value}</span>
            </div>
          ))}
        </div>
        <span className="page-number left">{currentPage}</span>
      </div>
    );
  };

  // Determine what's on the right page
  const renderRightPage = () => {
    if (!coverOpened) return null;

    if (currentPage === 0) {
      return <WelcomePage onNext={nextPage} />;
    }

    const formPageIndex = currentPage - 1;
    if (formPageIndex < totalFormPages) {
      return (
        <FormPage
          step={steps[formPageIndex]}
          formData={formData}
          onUpdate={updateFormData}
          onComplete={() => handleStepComplete(formPageIndex)}
          isGenerating={isGenerating}
          pageNumber={currentPage + 1}
        />
      );
    }

    if (formPageIndex === totalFormPages) {
      return (
        <ChatPage
          messages={chatMessages}
          onSend={sendChatMessage}
          subject={formData.subject || 'your chosen subject'}
          userName={formData.name || 'Explorer'}
          onComplete={completeJourney}
          pageNumber={currentPage + 1}
        />
      );
    }

    if (journeyComplete) {
      return (
        <SummaryPage
          formData={formData}
          subject={formData.subject || 'your chosen subject'}
          userName={formData.name || 'Explorer'}
          pageNumber={currentPage + 1}
        />
      );
    }

    return null;
  };

  return (
    <div className="flipbook-container">
      <div className="flipbook" style={{ width: 'var(--book-width)', height: 'var(--book-height)' }}>
        {/* Left page background */}
        {coverOpened && renderLeftPage()}

        {/* Book spine */}
        {coverOpened && <div className="book-spine" />}

        {/* Right side pages (flippable) */}
        {coverOpened && (
          <div style={{ position: 'absolute', width: '50%', height: '100%', right: 0 }}>
            <div className="page-front" style={{ position: 'relative', width: '100%', height: '100%' }}>
              {renderRightPage()}
            </div>
          </div>
        )}

        {/* Front cover */}
        <CoverPage opened={coverOpened} onOpen={openCover} />

        {/* Navigation arrows */}
        {coverOpened && currentPage > 0 && (
          <button className="nav-arrow left" onClick={prevPage} aria-label="Previous page">
            &#8249;
          </button>
        )}
        {coverOpened && currentPage < totalPages - 1 && (
          <button className="nav-arrow right" onClick={nextPage} aria-label="Next page">
            &#8250;
          </button>
        )}

        {/* Progress bar */}
        {coverOpened && (
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}

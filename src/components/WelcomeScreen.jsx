import React from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { SAMPLE_CARDS } from '../data/samples';
import { MODES } from '../prompts/systemPrompt';

function SampleSvgIcon({ mode }) {
  if (mode === 'prescription') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="custom-sample-svg" aria-hidden="true">
        <rect x="6" y="4" width="24" height="28" rx="6" fill="rgba(20, 184, 166, 0.16)" stroke="#2DD4BF" strokeWidth="1.8" />
        <path d="M12 13H24" stroke="#5EEAD4" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 18.5H20" stroke="#99F6E4" strokeWidth="2" strokeLinecap="round" />
        <circle cx="23.5" cy="24.5" r="4.5" fill="#0F172A" stroke="#2DD4BF" strokeWidth="1.6" />
        <path d="M23.5 22.5V24.7L25 25.8" stroke="#5EEAD4" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === 'lab') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="custom-sample-svg" aria-hidden="true">
        <path d="M14 5H22M15.5 5V13.5L9.5 25.5C8.5 27.5 9.9 30 12.2 30H23.8C26.1 30 27.5 27.5 26.5 25.5L20.5 13.5V5" fill="rgba(56, 189, 248, 0.14)" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.5 22.5H24.5" stroke="#7DD3FC" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="16" cy="26" r="1.5" fill="#7DD3FC" />
        <circle cx="21" cy="25" r="1.2" fill="#38BDF8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" fill="none" className="custom-sample-svg" aria-hidden="true">
      <rect x="6" y="7" width="24" height="22" rx="5.5" fill="rgba(245, 158, 11, 0.15)" stroke="#FBBF24" strokeWidth="1.8" />
      <path d="M11 13H25M11 18H19M11 23H16" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M22.5 24C25 24 27 22 27 19.2C24.4 19.2 22.5 21.1 22.5 24Z" fill="#34D399" fillOpacity="0.35" stroke="#34D399" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function WelcomeScreen({ activeMode, language, onSelectSample }) {
  const modeInfo = MODES.find((m) => m.id === activeMode) || MODES[0];

  return (
    <section className="welcome-screen">
      <div className="welcome-hero">
        <div className="welcome-pill">
          <ShieldCheck size={14} />
          <span>
            {language === 'ur-roman'
              ? 'Asaan Roman Urdu aur English mein samajh'
              : 'Plain-language medical clarity'}
          </span>
        </div>
        <h1 className="welcome-title">
          Understand your health records <span className="text-teal">in seconds</span>
        </h1>
        <p className="welcome-subtitle">
          {modeInfo.description} Paste text, attach an image below, or launch one of the 1-click
          demos.
        </p>
      </div>

      <div className="sample-grid">
        {SAMPLE_CARDS.map((card) => {
          const isCurrentMode = card.mode === activeMode;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectSample(card)}
              className={`sample-card sample-card--${card.accent} ${
                isCurrentMode ? 'sample-card--highlighted' : ''
              }`}
            >
              <div className="sample-card-top">
                <span className="sample-icon">
                  <SampleSvgIcon mode={card.mode} />
                </span>
                <span className="sample-badge">{card.badge}</span>
              </div>
              <h2 className="sample-title">{card.title}</h2>
              <p className="sample-desc">{card.subtitle}</p>
              <div className="sample-cta">
                <span>Try 1-click demo</span>
                <ArrowUpRight size={15} />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

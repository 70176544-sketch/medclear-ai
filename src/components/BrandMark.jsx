import React from 'react';

export function BrandMark({ size = 'md', glowing = false }) {
  return (
    <div className={`brand-mark brand-mark--${size} ${glowing ? 'brand-mark--glow' : ''}`}>
      <span className="brand-icon-wrap" aria-hidden="true">
        <svg
          className="brand-svg"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="medclearEmblemBg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#0F766E" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="medclearStroke" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="100%" stopColor="#14B8A6" />
            </linearGradient>
          </defs>
          <rect
            x="3.5"
            y="3.5"
            width="41"
            height="41"
            rx="13"
            fill="url(#medclearEmblemBg)"
            stroke="url(#medclearStroke)"
            strokeWidth="2"
          />
          <path
            d="M21 12.5H27V21H35.5V27H27V35.5H21V27H12.5V21H21V12.5Z"
            fill="rgba(20, 184, 166, 0.24)"
          />
          <path
            d="M9 24H15.2L18.8 16L23.5 32.5L28 19.2L31.2 24H39"
            stroke="#5EEAD4"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pulse-path"
          />
        </svg>
      </span>
      <span className="brand-text">
        MedClear <span className="brand-ai">AI</span>
      </span>
    </div>
  );
}

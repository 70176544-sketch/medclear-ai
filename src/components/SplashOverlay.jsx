import React, { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

export function SplashOverlay({ targetRef, onComplete }) {
  const [phase, setPhase] = useState('center'); // 'center' | 'docking' | 'done'
  const [dockStyle, setDockStyle] = useState({});

  useEffect(() => {
    const startDockTimer = setTimeout(() => {
      let tx = 0;
      let ty = -window.innerHeight * 0.42;
      let scale = 0.62;

      if (targetRef?.current) {
        const targetRect = targetRef.current.getBoundingClientRect();
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
        const targetCenterX = targetRect.left + targetRect.width / 2;
        const targetCenterY = targetRect.top + targetRect.height / 2;
        tx = targetCenterX - centerX;
        ty = targetCenterY - centerY;
        scale = 0.62;
      }

      setDockStyle({
        transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
        opacity: 0.98,
      });
      setPhase('docking');
    }, 1600);

    const finishTimer = setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, 2250);

    return () => {
      clearTimeout(startDockTimer);
      clearTimeout(finishTimer);
    };
  }, [targetRef, onComplete]);

  if (phase === 'done') return null;

  return (
    <div
      className={`splash-overlay ${phase === 'docking' ? 'splash-overlay--fading' : ''}`}
      aria-hidden="true"
    >
      <div className="splash-ambient-glow" />

      {/* Full-width glowing ECG heartbeat line flowing behind the emblem */}
      <svg
        className={`splash-ecg-svg ${phase === 'docking' ? 'splash-ecg-svg--fading' : ''}`}
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="ecgWaveGrad" x1="0" y1="110" x2="1440" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14B8A6" stopOpacity="0" />
            <stop offset="22%" stopColor="#14B8A6" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#5EEAD4" stopOpacity="0.95" />
            <stop offset="78%" stopColor="#14B8A6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
          </linearGradient>
          <filter id="ecgGlow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle baseline grid line */}
        <line x1="0" y1="115" x2="1440" y2="115" stroke="rgba(20, 184, 166, 0.14)" strokeWidth="1" />

        {/* Flowing ECG heartbeat path */}
        <path
          className="splash-ecg-trace"
          d="M0 115 H190 L215 115 L232 95 L248 132 L268 48 L290 172 L308 98 L324 115 H530 L555 115 L572 90 L588 135 L610 34 L634 182 L654 96 L672 115 H840 L862 115 L880 94 L896 132 L918 44 L940 174 L958 100 L976 115 H1180 L1202 115 L1218 96 L1234 128 L1254 58 L1274 164 L1292 102 L1310 115 H1440"
          stroke="url(#ecgWaveGrad)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#ecgGlow)"
        />
      </svg>

      <div
        className={`splash-brand-stage ${phase === 'docking' ? 'splash-brand-stage--docking' : ''}`}
        style={phase === 'docking' ? dockStyle : undefined}
      >
        <BrandMark size="lg" glowing />
        <p className={`splash-tagline ${phase === 'docking' ? 'splash-tagline--hidden' : ''}`}>
          Clarity for prescriptions, labs &amp; nutrition labels
        </p>
      </div>
    </div>
  );
}

import React from 'react';
import {
  FileText,
  FlaskConical,
  Tag,
  Trash2,
  Copy,
  Check,
  Sun,
  Moon,
  Sparkles,
  History,
  Stethoscope,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { MODES } from '../prompts/systemPrompt';

const MODE_ICONS = {
  prescription: FileText,
  lab: FlaskConical,
  label: Tag,
  doctor: Stethoscope,
};

export function HeaderBar({
  activeMode,
  onSelectMode,
  onClearChat,
  onCopySummary,
  onOpenHistory,
  historyCount,
  hasMessages,
  hasCopyableSummary,
  copiedSummary,
  theme,
  onToggleTheme,
  brandRef,
  splashDone,
  hasGeminiKey,
}) {
  return (
    <header className="top-header">
      <div className="top-header-inner">
        <div
          ref={brandRef}
          className={`header-brand-slot ${splashDone ? 'header-brand-slot--visible' : ''}`}
        >
          <BrandMark size="sm" />
        </div>

        <nav className="mode-chips" aria-label="Analysis modes">
          {MODES.map((mode) => {
            const Icon = MODE_ICONS[mode.id] || FileText;
            const isActive = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className={`mode-chip ${isActive ? 'mode-chip--active' : ''}`}
                title={mode.description}
              >
                <Icon size={15} />
                <span className="mode-chip-full">{mode.label}</span>
                <span className="mode-chip-short">{mode.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <span
            className={`engine-badge ${hasGeminiKey ? 'engine-badge--live' : ''}`}
            title={
              hasGeminiKey
                ? 'Connected to Gemini API via .env'
                : 'Running out-of-the-box local demo parser'
            }
          >
            <Sparkles size={12} />
            <span>{hasGeminiKey ? 'Gemini Live' : 'Demo Ready'}</span>
          </span>

          <button
            type="button"
            onClick={onOpenHistory}
            className="header-btn"
            title="View recent decoded checks"
          >
            <History size={14} />
            <span>History</span>
            {historyCount > 0 && <span className="history-count-pill">{historyCount}</span>}
          </button>

          {hasCopyableSummary && (
            <button
              type="button"
              onClick={onCopySummary}
              className={`header-btn ${copiedSummary ? 'header-btn--success' : ''}`}
              title="Copy latest AI summary to clipboard"
            >
              {copiedSummary ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
            </button>
          )}

          {hasMessages && (
            <button
              type="button"
              onClick={onClearChat}
              className="header-btn header-btn--danger"
              title="Clear conversation"
            >
              <Trash2 size={14} />
              <span>Clear Chat</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="theme-toggle-btn"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}

import React, { useState } from 'react';
import { User, Sparkles, Volume2, Square, Copy, Check, AlertCircle } from 'lucide-react';
import { StructuredResponse } from './StructuredResponse';

export function ChatMessage({
  message,
  isSpeaking,
  onToggleSpeak,
  onCopySummary,
  onFollowUpChip,
  isBusy,
}) {
  const [copiedBubble, setCopiedBubble] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="chat-row chat-row--user chat-row--animate">
        <div className="user-bubble">
          {message.imagePreviewUrl && (
            <div className="user-image-wrap">
              <img
                src={message.imagePreviewUrl}
                alt={message.imageName || 'Uploaded medical document'}
                className="user-image-thumb"
              />
            </div>
          )}
          {message.text && <p className="user-text">{message.text}</p>}
        </div>
        <div className="avatar avatar--user" aria-hidden="true">
          <User size={16} />
        </div>
      </div>
    );
  }

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleCopyFollowUp = async () => {
    const ok = await onCopySummary?.(message.followUpText);
    if (ok !== false) {
      setCopiedBubble(true);
      setTimeout(() => setCopiedBubble(false), 1800);
    }
  };

  return (
    <div className="chat-row chat-row--assistant chat-row--animate">
      <div className="avatar avatar--ai" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" className="avatar-pulse-svg">
          <path
            d="M3 12H7.5L10 6.5L13.5 18L16.5 9.5L18.5 12H21"
            stroke="#5EEAD4"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="assistant-bubble-wrap">
        {message.isLoading ? (
          <div className="analyzing-shimmer-card">
            <div className="analyzing-head">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-label">MedClear AI is analyzing your record...</span>
            </div>
            <div className="shimmer-line shimmer-line--wide" />
            <div className="shimmer-line shimmer-line--mid" />
            <div className="shimmer-line shimmer-line--short" />
          </div>
        ) : message.followUpText ? (
          <div
            className={`followup-chat-bubble ${
              message.isError ? 'followup-chat-bubble--error' : ''
            }`}
          >
            <div className="followup-bubble-head">
              <span className="structured-mode-tag">
                {message.isError ? <AlertCircle size={13} /> : <Sparkles size={12} />}
                <span>
                  {message.isError
                    ? 'Request Error'
                    : message.followUpMode === 'doctor'
                    ? 'MedClear AI • General Doctor'
                    : 'MedClear AI • Follow-Up'}
                </span>
              </span>

              <div className="card-header-actions">
                {!message.isError && (
                  <span className="source-tag">
                    {message.followUpSource === 'gemini' ? 'Gemini AI' : 'Smart Local Demo'}
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleCopyFollowUp}
                  className={`card-action-btn ${copiedBubble ? 'card-action-btn--success' : ''}`}
                  title="Copy reply"
                >
                  {copiedBubble ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedBubble ? 'Copied' : 'Copy'}</span>
                </button>

                {speechSupported && !message.isError && (
                  <button
                    type="button"
                    onClick={() => onToggleSpeak?.(message.id, message.followUpText)}
                    className={`card-action-btn ${isSpeaking ? 'card-action-btn--speaking' : ''}`}
                    title={isSpeaking ? 'Stop reading aloud' : 'Listen to reply'}
                  >
                    {isSpeaking ? <Square size={12} /> : <Volume2 size={14} />}
                    <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="followup-bubble-body">{message.followUpText}</div>
          </div>
        ) : (
          <StructuredResponse
            data={message.structured}
            language={message.language}
            isSpeaking={isSpeaking}
            onToggleSpeak={() => onToggleSpeak?.(message.id, message.structured)}
            onCopySummary={onCopySummary}
            onFollowUpChip={onFollowUpChip}
            isBusy={isBusy}
          />
        )}
      </div>
    </div>
  );
}

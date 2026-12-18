import React from 'react';
import { User } from 'lucide-react';
import { StructuredResponse } from './StructuredResponse';

export function ChatMessage({
  message,
  isSpeaking,
  onToggleSpeak,
  onCopySummary,
  onFollowUpChip,
  isBusy,
}) {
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

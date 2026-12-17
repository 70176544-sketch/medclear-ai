import React, { useRef } from 'react';
import { ImagePlus, Send, X, Globe } from 'lucide-react';
import { LANGUAGES, MODES } from '../prompts/systemPrompt';

export function InputBar({
  text,
  onTextChange,
  imagePreview,
  imageName,
  onImageSelect,
  onRemoveImage,
  language,
  onLanguageChange,
  activeMode,
  isLoading,
  onSubmit,
}) {
  const fileInputRef = useRef(null);
  const modeInfo = MODES.find((m) => m.id === activeMode) || MODES[0];

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && (text.trim() || imagePreview)) {
        onSubmit();
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    e.target.value = '';
  };

  const canSend = !isLoading && (text.trim().length > 0 || Boolean(imagePreview));

  return (
    <div className="input-dock">
      <div className="input-container">
        {imagePreview && (
          <div className="attachment-preview-row">
            <div className="attachment-pill">
              <img src={imagePreview} alt={imageName || 'Attachment'} className="attachment-thumb" />
              <span className="attachment-name">{imageName || 'Uploaded image'}</span>
              <button
                type="button"
                onClick={onRemoveImage}
                className="attachment-remove"
                aria-label="Remove uploaded image"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={modeInfo.placeholder}
          rows={2}
          className="chat-textarea"
          aria-label="Paste medical text or ask a question"
        />

        <div className="input-toolbar">
          <div className="input-toolbar-left">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden-file-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="toolbar-btn"
              title="Upload prescription, lab report, or product label image"
            >
              <ImagePlus size={17} />
              <span>Upload Image</span>
            </button>

            <div className="lang-toggle" role="group" aria-label="Output language">
              <Globe size={14} className="lang-icon" />
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onLanguageChange(lang.id)}
                  className={`lang-option ${language === lang.id ? 'lang-option--active' : ''}`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            className={`send-btn ${canSend ? 'send-btn--ready' : ''}`}
            aria-label="Send message"
          >
            <span>Analyze</span>
            <Send size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

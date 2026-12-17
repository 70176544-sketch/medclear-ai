import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SplashOverlay } from './components/SplashOverlay';
import { HeaderBar } from './components/HeaderBar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatMessage } from './components/ChatMessage';
import { InputBar } from './components/InputBar';
import { analyzeMedicalInput } from './services/aiService';

function formatSummaryForClipboard(structured) {
  if (!structured) return '';
  const parts = [structured.title, structured.summary];

  if (structured.prescriptionSchedule?.length) {
    parts.push(
      'Schedule:\n' +
        structured.prescriptionSchedule
          .map(
            (r) =>
              `- ${r.medicine} (${r.shorthand}): Morning ${r.morning}, Afternoon ${r.afternoon}, Evening ${r.evening}, Night ${r.night} | ${r.foodRule}`
          )
          .join('\n')
    );
  }

  if (structured.labMarkers?.length) {
    parts.push(
      'Lab Markers:\n' +
        structured.labMarkers
          .map((m) => `- ${m.marker}: ${m.value} [${m.status}] (Ref: ${m.referenceRange})`)
          .join('\n')
    );
  }

  if (structured.labelAnalysis?.warnings?.length) {
    parts.push(
      'Label Warnings:\n' +
        structured.labelAnalysis.warnings
          .map((w) => `- ${w.nutrient} (${w.level}): ${w.detail}`)
          .join('\n')
    );
  }

  if (structured.questionsForDoctor?.length) {
    parts.push(
      'Questions to Ask Your Doctor:\n' +
        structured.questionsForDoctor.map((q, i) => `${i + 1}. ${q}`).join('\n')
    );
  }

  if (structured.disclaimer) {
    parts.push(`Note: ${structured.disclaimer}`);
  }

  return parts.filter(Boolean).join('\n\n');
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('medclear-theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeMode, setActiveMode] = useState('prescription');
  const [language, setLanguage] = useState('en');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const headerBrandRef = useRef(null);
  const chatEndRef = useRef(null);

  const hasGeminiKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('medclear-theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  const handleSplashComplete = useCallback(() => {
    setSplashDone(true);
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const latestStructured = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant' && !messages[i].isLoading && messages[i].structured) {
        return messages[i].structured;
      }
    }
    return null;
  }, [messages]);

  const handleCopySummary = async () => {
    if (!latestStructured) return;
    const text = formatSummaryForClipboard(latestStructured);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // fallback if clipboard API unavailable
    }
  };

  const handleImageSelect = (file) => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
  };

  const submitAnalysis = async ({
    textOverride,
    modeOverride,
    fileOverride,
    previewOverride,
  } = {}) => {
    const finalText = (textOverride ?? inputText).trim();
    const finalMode = modeOverride ?? activeMode;
    const finalFile = fileOverride !== undefined ? fileOverride : imageFile;
    const finalPreview = previewOverride !== undefined ? previewOverride : imagePreview;

    if (!finalText && !finalFile) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: finalText,
      imageName: finalFile?.name || '',
      imagePreviewUrl: finalPreview || '',
    };

    const loadingId = `assistant-${Date.now() + 1}`;
    const loadingMsg = {
      id: loadingId,
      role: 'assistant',
      isLoading: true,
      language,
    };

    const priorHistory = messages;
    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    if (textOverride === undefined) {
      setInputText('');
      setImageFile(null);
      setImagePreview('');
    }
    setIsLoading(true);

    try {
      const result = await analyzeMedicalInput({
        text: finalText,
        imageFile: finalFile,
        mode: finalMode,
        language,
        history: priorHistory,
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingId
            ? {
                ...m,
                isLoading: false,
                structured: result,
                language,
              }
            : m
        )
      );
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingId
            ? {
                ...m,
                isLoading: false,
                language,
                structured: {
                  mode: finalMode,
                  source: 'demo',
                  title: 'Unable to process request',
                  summary: error?.message || 'An unexpected error occurred.',
                  prescriptionSchedule: [],
                  labMarkers: [],
                  labelAnalysis: null,
                  followUpAnswer: '',
                  questionsForDoctor: [
                    'Could you share this prescription or report directly with your doctor or pharmacist?',
                  ],
                  disclaimer:
                    'MedClear AI is an informational tool only and does not provide medical diagnosis.',
                },
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSample = (sampleCard) => {
    setActiveMode(sampleCard.mode);
    submitAnalysis({
      textOverride: sampleCard.inputText,
      modeOverride: sampleCard.mode,
      fileOverride: null,
      previewOverride: '',
    });
  };

  const handleClearChat = () => {
    setMessages([]);
    setInputText('');
    setCopiedSummary(false);
    handleRemoveImage();
  };

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />

      <SplashOverlay targetRef={headerBrandRef} onComplete={handleSplashComplete} />

      <HeaderBar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        onClearChat={handleClearChat}
        onCopySummary={handleCopySummary}
        hasMessages={messages.length > 0}
        hasCopyableSummary={Boolean(latestStructured)}
        copiedSummary={copiedSummary}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        brandRef={headerBrandRef}
        splashDone={splashDone}
        hasGeminiKey={hasGeminiKey}
      />

      <main className={`main-stage ${splashDone ? 'main-stage--visible' : ''}`}>
        <div className="chat-container">
          {messages.length === 0 ? (
            <WelcomeScreen
              activeMode={activeMode}
              language={language}
              onSelectSample={handleSelectSample}
            />
          ) : (
            <div className="messages-feed" aria-live="polite">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              <div ref={chatEndRef} className="chat-scroll-anchor" />
            </div>
          )}
        </div>
      </main>

      <InputBar
        text={inputText}
        onTextChange={setInputText}
        imagePreview={imagePreview}
        imageName={imageFile?.name}
        onImageSelect={handleImageSelect}
        onRemoveImage={handleRemoveImage}
        language={language}
        onLanguageChange={setLanguage}
        activeMode={activeMode}
        isLoading={isLoading}
        onSubmit={() => submitAnalysis()}
      />
    </div>
  );
}

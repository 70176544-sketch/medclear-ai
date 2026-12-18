import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SplashOverlay } from './components/SplashOverlay';
import { HeaderBar } from './components/HeaderBar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatMessage } from './components/ChatMessage';
import { InputBar } from './components/InputBar';
import { HistoryDrawer } from './components/HistoryDrawer';
import {
  analyzeMedicalInput,
  askGeneralDoctor,
  sendChatFollowUp,
} from './services/aiService';

const HISTORY_STORAGE_KEY = 'medclear-history';
const MAX_HISTORY_SESSIONS = 10;

function loadHistorySessions() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_SESSIONS) : [];
  } catch {
    return [];
  }
}

function sanitizeMessagesForStorage(messages) {
  return messages
    .filter((m) => !m.isLoading)
    .map((m) => ({
      id: m.id,
      role: m.role,
      text: m.text || '',
      imageName: m.imageName || '',
      language: m.language || 'en',
      structured: m.structured || null,
      followUpText: m.followUpText || '',
      followUpSource: m.followUpSource || '',
      followUpMode: m.followUpMode || '',
      isError: Boolean(m.isError),
    }));
}

function formatSummaryForClipboard(target) {
  if (!target) return '';
  if (typeof target === 'string') return target;

  const parts = [target.title, target.summary];

  if (target.followUpAnswer) {
    parts.push(target.followUpAnswer);
  }

  if (target.prescriptionSchedule?.length) {
    parts.push(
      'Schedule:\n' +
        target.prescriptionSchedule
          .map(
            (r) =>
              `- ${r.medicine} (${r.shorthand}): Morning ${r.morning}, Afternoon ${r.afternoon}, Evening ${r.evening}, Night ${r.night} | ${r.foodRule}`
          )
          .join('\n')
    );
  }

  if (target.labMarkers?.length) {
    parts.push(
      'Lab Markers:\n' +
        target.labMarkers
          .map((m) => `- ${m.marker}: ${m.value} [${m.status}] (Ref: ${m.referenceRange})`)
          .join('\n')
    );
  }

  if (target.labelAnalysis?.warnings?.length) {
    parts.push(
      'Label Warnings:\n' +
        target.labelAnalysis.warnings
          .map((w) => `- ${w.nutrient} (${w.level}): ${w.detail}`)
          .join('\n')
    );
  }

  if (target.excessEffects?.length) {
    parts.push(
      'What Happens If Used in Excess?:\n' +
        target.excessEffects.map((e) => `- ${e}`).join('\n')
    );
  }

  if (target.questionsForDoctor?.length) {
    parts.push(
      'Questions to Ask Your Doctor:\n' +
        target.questionsForDoctor
          .map((item, i) => {
            if (item && typeof item === 'object') {
              return `${i + 1}. ${item.question}${item.answer ? `\n   Answer: ${item.answer}` : ''}`;
            }
            return `${i + 1}. ${item}`;
          })
          .join('\n')
    );
  }

  if (target.disclaimer) {
    parts.push(`Note: ${target.disclaimer}`);
  }

  return parts.filter(Boolean).join('\n\n');
}

function buildSpeechText(payload) {
  if (!payload) return '';
  if (typeof payload === 'string') return payload;
  return [payload.title, payload.summary, payload.followUpAnswer]
    .filter(Boolean)
    .join('. ');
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
  const [currentSessionId, setCurrentSessionId] = useState(() => `session-${Date.now()}`);
  const [historySessions, setHistorySessions] = useState(loadHistorySessions);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState(null);

  const headerBrandRef = useRef(null);
  const chatEndRef = useRef(null);
  const lastUploadedFileRef = useRef(null);

  const hasGeminiKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('medclear-theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historySessions));
    } catch {
      // ignore storage quota errors
    }
  }, [historySessions]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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

  const hasDecodedContext = useMemo(
    () =>
      messages.some(
        (m) => m.role === 'assistant' && !m.isLoading && !m.isError && Boolean(m.structured)
      ),
    [messages]
  );

  const latestCopyable = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i];
      if (m.role === 'assistant' && !m.isLoading && !m.isError) {
        if (m.structured) return m.structured;
        if (m.followUpText) return m.followUpText;
      }
    }
    return null;
  }, [messages]);

  const copyStructuredToClipboard = useCallback(
    async (explicitTarget) => {
      const target = explicitTarget || latestCopyable;
      if (!target) return false;
      const text = formatSummaryForClipboard(target);
      try {
        await navigator.clipboard.writeText(text);
        if (!explicitTarget) {
          setCopiedSummary(true);
          setTimeout(() => setCopiedSummary(false), 2000);
        }
        return true;
      } catch {
        return false;
      }
    },
    [latestCopyable]
  );

  const handleToggleSpeak = useCallback(
    (messageId, payload) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      if (speakingMessageId === messageId) {
        stopSpeech();
        return;
      }

      const speechText = buildSpeechText(payload);
      if (!speechText) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.rate = 0.98;
      utterance.pitch = 1;
      utterance.onend = () => {
        setSpeakingMessageId((curr) => (curr === messageId ? null : curr));
      };
      utterance.onerror = () => {
        setSpeakingMessageId((curr) => (curr === messageId ? null : curr));
      };

      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utterance);
    },
    [speakingMessageId, stopSpeech]
  );

  const saveSessionToHistory = useCallback(
    (sessionId, sessionMode, sessionLanguage, updatedMessages, latestStructured) => {
      const sanitized = sanitizeMessagesForStorage(updatedMessages);
      if (sanitized.length === 0) return;
      const firstUser = sanitized.find((m) => m.role === 'user');
      const firstStructured = sanitized.find((m) => m.structured)?.structured;
      const firstFollowUp = sanitized.find((m) => m.followUpText && !m.isError)?.followUpText;
      const title =
        latestStructured?.title ||
        firstStructured?.title ||
        firstUser?.text?.slice(0, 60) ||
        'MedClear Check';
      const snippet =
        latestStructured?.summary?.slice(0, 96) ||
        firstStructured?.summary?.slice(0, 96) ||
        firstFollowUp?.slice(0, 96) ||
        firstUser?.text?.slice(0, 96) ||
        firstUser?.imageName ||
        '';

      const entry = {
        id: sessionId,
        mode: sessionMode,
        language: sessionLanguage,
        title,
        snippet,
        timestamp: Date.now(),
        messages: sanitized,
      };

      setHistorySessions((prev) => {
        const filtered = prev.filter((item) => item.id !== sessionId);
        return [entry, ...filtered].slice(0, MAX_HISTORY_SESSIONS);
      });
    },
    []
  );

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
    languageOverride,
    fileOverride,
    previewOverride,
    forceFollowUp = false,
  } = {}) => {
    if (isLoading) return;

    const finalText = (textOverride ?? inputText).trim();
    const finalMode = modeOverride ?? activeMode;
    const finalLanguage = languageOverride ?? language;
    const finalFile = fileOverride !== undefined ? fileOverride : imageFile;
    const finalPreview = previewOverride !== undefined ? previewOverride : imagePreview;

    if (!finalText && !finalFile) return;

    const isFollowUpTurn = forceFollowUp || (hasDecodedContext && !finalFile);
    const activeSessId = currentSessionId;
    if (finalFile) {
      lastUploadedFileRef.current = finalFile;
    } else if (!isFollowUpTurn && finalMode !== 'doctor') {
      lastUploadedFileRef.current = null;
    }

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
      language: finalLanguage,
    };

    const priorHistory = messages;
    const withPending = [...priorHistory, userMsg, loadingMsg];
    setMessages(withPending);

    if (textOverride === undefined) {
      setInputText('');
      setImageFile(null);
      setImagePreview('');
    }
    setIsLoading(true);

    try {
      const resolvedLanguage = /explain in roman urdu/i.test(finalText)
        ? 'ur-roman'
        : finalLanguage;

      if (finalMode === 'doctor') {
        const doctorReply = await askGeneralDoctor({
          question: finalText,
          imageFile: finalFile || (!finalText ? lastUploadedFileRef.current : null),
          language: resolvedLanguage,
          history: priorHistory,
        });

        const completedMessages = withPending.map((m) =>
          m.id === loadingId
            ? {
                ...m,
                isLoading: false,
                followUpText: doctorReply.text,
                followUpSource: doctorReply.source,
                followUpMode: 'doctor',
                language: resolvedLanguage,
              }
            : m
        );

        setMessages(completedMessages);
        saveSessionToHistory(activeSessId, 'doctor', resolvedLanguage, completedMessages, null);
      } else if (isFollowUpTurn) {
        const followUpReply = await sendChatFollowUp({
          question: finalText,
          mode: finalMode,
          language: resolvedLanguage,
          history: priorHistory,
          contextImageFile: lastUploadedFileRef.current,
        });

        const completedMessages = withPending.map((m) =>
          m.id === loadingId
            ? {
                ...m,
                isLoading: false,
                followUpText: followUpReply.text,
                followUpSource: followUpReply.source,
                followUpMode: finalMode,
                language: resolvedLanguage,
              }
            : m
        );

        setMessages(completedMessages);
        saveSessionToHistory(activeSessId, finalMode, resolvedLanguage, completedMessages, null);
      } else {
        const result = await analyzeMedicalInput({
          text: finalText,
          imageFile: finalFile,
          mode: finalMode,
          language: resolvedLanguage,
          history: priorHistory,
        });

        const completedMessages = withPending.map((m) =>
          m.id === loadingId
            ? {
                ...m,
                isLoading: false,
                structured: result,
                language: resolvedLanguage,
              }
            : m
        );

        setMessages(completedMessages);
        saveSessionToHistory(activeSessId, finalMode, resolvedLanguage, completedMessages, result);
      }
    } catch (error) {
      const errMessage = error?.message || 'An unexpected error occurred.';
      console.error('MedClear request error:', errMessage, error);

      const erroredMessages = withPending.map((m) =>
        m.id === loadingId
          ? {
              ...m,
              isLoading: false,
              isError: true,
              followUpText: errMessage,
              language: finalLanguage,
            }
          : m
      );
      setMessages(erroredMessages);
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
      forceFollowUp: false,
    });
  };

  const handleSelectDoctorChip = (chipText) => {
    setActiveMode('doctor');
    submitAnalysis({
      textOverride: chipText,
      modeOverride: 'doctor',
      fileOverride: null,
      previewOverride: '',
      forceFollowUp: false,
    });
  };

  const handleFollowUpChip = (chipText, cardMode) => {
    const targetMode = cardMode || activeMode;
    const isRomanUrduChip = /explain in roman urdu/i.test(chipText);
    if (isRomanUrduChip) {
      setLanguage('ur-roman');
    }
    submitAnalysis({
      textOverride: chipText,
      modeOverride: targetMode,
      languageOverride: isRomanUrduChip ? 'ur-roman' : language,
      fileOverride: null,
      previewOverride: '',
      forceFollowUp: true,
    });
  };

  const handleClearChat = () => {
    stopSpeech();
    lastUploadedFileRef.current = null;
    setMessages([]);
    setCurrentSessionId(`session-${Date.now()}`);
    setInputText('');
    setCopiedSummary(false);
    handleRemoveImage();
  };

  const handleSelectHistorySession = (session) => {
    stopSpeech();
    lastUploadedFileRef.current = null;
    setActiveMode(session.mode || 'prescription');
    setLanguage(session.language || 'en');
    setMessages(session.messages || []);
    setCurrentSessionId(session.id);
    setInputText('');
    setCopiedSummary(false);
    handleRemoveImage();
    setIsHistoryOpen(false);
  };

  const handleClearHistory = () => {
    setHistorySessions([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />

      <SplashOverlay targetRef={headerBrandRef} onComplete={handleSplashComplete} />

      <HeaderBar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        onClearChat={handleClearChat}
        onCopySummary={() => copyStructuredToClipboard()}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={historySessions.length}
        hasMessages={messages.length > 0}
        hasCopyableSummary={Boolean(latestCopyable)}
        copiedSummary={copiedSummary}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        brandRef={headerBrandRef}
        splashDone={splashDone}
        hasGeminiKey={hasGeminiKey}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={historySessions}
        activeSessionId={messages.length > 0 ? currentSessionId : null}
        onSelectSession={handleSelectHistorySession}
        onClearHistory={handleClearHistory}
      />

      <main className={`main-stage ${splashDone ? 'main-stage--visible' : ''}`}>
        <div className="chat-container">
          {messages.length === 0 ? (
            <WelcomeScreen
              activeMode={activeMode}
              language={language}
              onSelectSample={handleSelectSample}
              onSelectDoctorChip={handleSelectDoctorChip}
            />
          ) : (
            <div className="messages-feed" aria-live="polite">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isSpeaking={speakingMessageId === msg.id}
                  onToggleSpeak={handleToggleSpeak}
                  onCopySummary={copyStructuredToClipboard}
                  onFollowUpChip={handleFollowUpChip}
                  isBusy={isLoading}
                />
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

import React, { useEffect } from 'react';
import {
  X,
  History,
  Trash2,
  FileText,
  FlaskConical,
  Tag,
  Stethoscope,
  Clock,
} from 'lucide-react';

const MODE_META = {
  prescription: { label: 'Prescription', Icon: FileText },
  lab: { label: 'Lab Report', Icon: FlaskConical },
  label: { label: 'Product Label', Icon: Tag },
  doctor: { label: 'General Doctor', Icon: Stethoscope },
};

function formatTimestamp(ts) {
  try {
    const date = new Date(ts);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recent';
  }
}

export function HistoryDrawer({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
  onClearHistory,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  return (
    <>
      <div
        className={`drawer-backdrop ${isOpen ? 'drawer-backdrop--open' : ''}`}
        onClick={onClose}
        aria-hidden={!isOpen}
      />

      <aside
        className={`history-drawer ${isOpen ? 'history-drawer--open' : ''}`}
        aria-label="Recent decoded sessions"
        aria-hidden={!isOpen}
      >
        <div className="drawer-header">
          <div className="drawer-title-group">
            <History size={18} className="drawer-title-icon" />
            <div>
              <h2 className="drawer-title">Recent Checks</h2>
              <p className="drawer-subtitle">Last {sessions.length} of 10 saved locally</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="drawer-close-btn"
            aria-label="Close history drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {sessions.length === 0 ? (
            <div className="drawer-empty">
              <History size={28} />
              <p>No decoded checks yet.</p>
              <span>Run any prescription, lab report, or product label to save it here.</span>
            </div>
          ) : (
            <div className="history-list">
              {sessions.map((session) => {
                const meta = MODE_META[session.mode] || MODE_META.prescription;
                const Icon = meta.Icon;
                const isActive = session.id === activeSessionId;

                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => onSelectSession(session)}
                    className={`history-item ${isActive ? 'history-item--active' : ''}`}
                  >
                    <div className="history-item-top">
                      <span className="history-mode-badge">
                        <Icon size={12} />
                        <span>{meta.label}</span>
                      </span>
                      <span className="history-time">
                        <Clock size={11} />
                        {formatTimestamp(session.timestamp)}
                      </span>
                    </div>
                    <div className="history-item-title">{session.title}</div>
                    {session.snippet && (
                      <div className="history-item-snippet">{session.snippet}</div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="drawer-footer">
            <button
              type="button"
              onClick={onClearHistory}
              className="drawer-clear-btn"
            >
              <Trash2 size={14} />
              <span>Clear History</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

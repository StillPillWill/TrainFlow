import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useAppStore } from '../lib/state-store';

/* ------------------------------------------------------------------ */
/*  ConsoleViewer — Bottom panel for log output                        */
/*  Like ComfyUI's console: severity colors, search, auto-scroll.     */
/* ------------------------------------------------------------------ */

const SEVERITY_COLORS: Record<string, string> = {
  info: '#888888',
  warning: '#ffd43b',
  error: '#ff6b6b',
  success: '#51cf66',
};

const SEVERITY_BG: Record<string, string> = {
  info: 'transparent',
  warning: 'rgba(255,212,59,0.06)',
  error: 'rgba(255,107,107,0.06)',
  success: 'rgba(81,207,102,0.06)',
};

const SEVERITY_LABELS: Record<string, string> = {
  info: 'INFO',
  warning: 'WARN',
  error: 'ERR ',
  success: ' OK ',
};

/** Highlight Python traceback lines and keywords */
function highlightPythonTraceback(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    // Traceback header
    if (line.startsWith('Traceback')) {
      return <span key={i} style={{ color: '#ff6b6b', fontWeight: 700 }}>{line}</span>;
    }
    // File reference lines
    if (/^\s*File\s+["']/.test(line)) {
      return <span key={i} style={{ color: '#888' }}>{line}</span>;
    }
    // Exception lines
    if (/^[A-Z]\w*(Error|Exception|Warning)/.test(line.trim())) {
      return <span key={i} style={{ color: '#ff6b6b', fontWeight: 600 }}>{line}</span>;
    }
    // Indented code context in traceback
    if (/^    \w/.test(line)) {
      return <span key={i} style={{ color: '#666' }}>{line}</span>;
    }
    return <span key={i}>{line}</span>;
  });
}

/** Simple syntax highlighter for log messages */
function highlightMessage(msg: string): React.ReactNode {
  if (msg.includes('Traceback') || msg.includes('Error') || msg.includes('Exception')) {
    return <>{highlightPythonTraceback(msg)}</>;
  }
  // Highlight quoted strings
  const parts = msg.split(/(`[^`]+`|"[^"]+"|'[^']+')/g);
  return (
    <>
      {parts.map((part, i) => {
        if (/^(`|'|"|")/.test(part)) {
          return <span key={i} style={{ color: '#ffd43b' }}>{part}</span>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export default function ConsoleViewer() {
  const consoleOpen = useAppStore((s) => s.ui.consoleOpen);
  const toggleConsole = useAppStore((s) => s.toggleConsole);
  const logs = useAppStore((s) => s.console.logs);

  const [search, setSearch] = useState('');
  const [paused, setPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to top (newest = first) unless paused
  useEffect(() => {
    if (!paused && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [logs.length, paused]);

  // Ctrl+` keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === '`') {
        e.preventDefault();
        toggleConsole();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggleConsole]);

  const filteredLogs = useMemo(() => {
    if (!search) return logs;
    const q = search.toLowerCase();
    return logs.filter((l) => l.message.toLowerCase().includes(q));
  }, [logs, search]);

  const handleClear = useCallback(() => {
    useAppStore.getState().clearConsoleLogs();
  }, []);

  if (!consoleOpen) return null;

  return (
    <div
      className="flex flex-col overflow-hidden select-none tf-bg-base"
      style={{
        borderTop: '1px solid var(--border-subtle)',
        height: 240,
        minHeight: 80,
      }}
    >
      {/* Toolbar */}
      <div
        className="flex items-center gap-2 px-3 py-1.5 shrink-0 tf-bg-panel"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        {/* Console icon + title */}
        <div className="flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-wider tf-text-muted" style={{ fontSize: 10 }}>
            Console
          </span>
          <span className="tf-badge tf-badge-neutral" style={{ fontSize: 9 }}>
            {filteredLogs.length}
          </span>
        </div>

        {/* Search */}
        <div className="flex-1 flex items-center gap-1" style={{ maxWidth: 320 }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setSearch(''); }}
            placeholder="Filter logs..."
            className="flex-1 rounded border bg-transparent px-2 py-0.5 text-xs outline-none tf-input"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="rounded px-1 py-0.5 text-xs tf-text-muted"
              title="Clear search (Esc)"
            >
              ✕
            </button>
          )}
        </div>

        {/* Pause auto-scroll */}
        <button
          onClick={() => setPaused((v) => !v)}
          className="tf-btn tf-btn-ghost text-xs"
          style={{
            background: paused ? 'var(--warning-muted)' : 'var(--bg-elevated)',
            color: paused ? 'var(--warning)' : 'var(--text-muted)',
            border: '1px solid var(--border-default)',
          }}
          title={paused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
        >
          {paused ? '▶ Play' : '⏸ Pause'}
        </button>

        {/* Clear */}
        <button
          onClick={handleClear}
          className="tf-btn tf-btn-ghost text-xs"
          style={{ border: '1px solid var(--border-default)' }}
          title="Clear console"
        >
          Clear
        </button>

        {/* Close */}
        <button
          onClick={toggleConsole}
          className="tf-btn tf-btn-ghost p-1"
          title="Close console (Ctrl+`)"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Log entries */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-1 font-mono text-xs"
        style={{ lineHeight: '18px' }}
      >
        {filteredLogs.length === 0 && (
          <div className="flex items-center justify-center h-full" style={{ color: '#555' }}>
            {search ? 'No matching logs' : 'Console output will appear here'}
          </div>
        )}
        {filteredLogs.map((log) => (
          <div
            key={log.id}
            className="flex items-start gap-2 rounded px-2 py-0.5"
            style={{ background: SEVERITY_BG[log.severity] }}
          >
            {/* Timestamp */}
            <span className="shrink-0" style={{ color: '#555', fontSize: 10, minWidth: 54 }}>
              {new Date(log.timestamp).toLocaleTimeString()}
            </span>

            {/* Severity badge */}
            <span
              className="shrink-0 rounded px-1 text-center"
              style={{
                color: SEVERITY_COLORS[log.severity],
                background: 'rgba(255,255,255,0.04)',
                fontSize: 9,
                fontWeight: 700,
                minWidth: 28,
              }}
            >
              {SEVERITY_LABELS[log.severity]}
            </span>

            {/* Node tag (optional) */}
            {log.node && (
              <span
                className="shrink-0 rounded px-1"
                style={{ color: '#4a9eff', background: 'rgba(74,158,255,0.1)', fontSize: 9 }}
              >
                {log.node}
              </span>
            )}

            {/* Message */}
            <span style={{ color: SEVERITY_COLORS[log.severity], flex: 1 }}>
              {highlightMessage(log.message)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

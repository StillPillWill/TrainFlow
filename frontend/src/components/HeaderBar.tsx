import { useState, useCallback } from 'react';
import { useAppStore } from '../lib/state-store';
import { useConnectionStatus } from '../api/useConnectionStatus';
import { useGraphExecution } from '../api/useGraphExecution';
import { useEditorStore } from '../lib/editor-store';
import UndoRedoManager from './editors/UndoRedoManager';

interface HeaderBarProps {
  selectedNodeId?: number | null;
  onDeleteSelected?: () => void;
}

export default function HeaderBar({ selectedNodeId, onDeleteSelected }: HeaderBarProps) {
  const workflowName = useAppStore((s) => s.workflow.name);
  const setWorkflowName = useAppStore((s) => s.setWorkflowName);
  const { status: connectionStatus } = useConnectionStatus();
  const { isExecuting, lastError, queuePrompt, executingNodeIds, stopExecutionAndClear } = useGraphExecution();
  const { isOpen: editorOpen, toggle: toggleEditor, isDirty } = useEditorStore();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('Untitled Workflow');
  const consoleOpen = useAppStore((s) => s.ui.consoleOpen);
  const toggleConsole = useAppStore((s) => s.toggleConsole);

  const commitName = useCallback(() => { setWorkflowName(draft); setEditing(false); }, [draft, setWorkflowName]);
  const handleQueue = useCallback(() => { if (!isExecuting && connectionStatus === 'connected') queuePrompt(); }, [isExecuting, connectionStatus, queuePrompt]);
  const handleStop = useCallback(async () => { await stopExecutionAndClear(); }, [stopExecutionAndClear]);

  const queueCount = isExecuting ? executingNodeIds.length : 0;

  return (
    <header className="flex items-center gap-0 h-12 select-none tf-bg-panel" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
      {/* Logo */}
      <div className="flex items-center gap-2 px-3">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="7" height="7" rx="1.5" fill="var(--accent)" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" fill="var(--success)" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" fill="var(--warning)" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" fill="var(--error)" />
        </svg>
        <span className="text-sm font-bold tf-text-primary">TrainFlow</span>
      </div>

      <div className="h-5 w-px" style={{ background: 'var(--border-subtle)' }} />

      {/* Undo/Redo */}
      <UndoRedoManager />

      <div className="h-5 w-px" style={{ background: 'var(--border-subtle)' }} />

      {/* Workflow name */}
      <div className="flex-1 px-3 flex items-center gap-2">
        {editing ? (
          <input autoFocus className="tf-input" style={{ maxWidth: 260 }} value={draft}
            onChange={(e) => setDraft(e.target.value)} onBlur={commitName}
            onKeyDown={(e) => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') { setDraft(workflowName); setEditing(false); } }}
          />
        ) : (
          <button className="tf-btn tf-btn-ghost cursor-text" onClick={() => { setDraft(workflowName); setEditing(true); }}>
            {workflowName}
            {isDirty && <span style={{ color: 'var(--warning)', fontSize: 8 }}>●</span>}
          </button>
        )}
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 px-3">
        <div className={`tf-badge ${connectionStatus === 'connected' ? 'tf-badge-success' : 'tf-badge-error'}`}>
          <span style={{ fontSize: 8 }}>●</span>
          <span>{connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}</span>
        </div>

        <div className={`tf-badge ${isExecuting ? 'tf-badge-warning' : 'tf-badge-neutral'}`}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h10" /></svg>
          Queue: {queueCount}
        </div>

        <button className="tf-btn tf-btn-primary"
          style={{ opacity: (connectionStatus === 'connected' && !isExecuting) ? 1 : 0.6, cursor: (connectionStatus === 'connected' && !isExecuting) ? 'pointer' : 'not-allowed' }}
          disabled={isExecuting || connectionStatus !== 'connected'} onClick={handleQueue}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,3 20,12 6,21" /></svg>
          {isExecuting ? 'Running...' : 'Queue Prompt'}
        </button>

        {isExecuting && (
          <button className="tf-btn" style={{ background: 'var(--error)', color: '#fff' }} onClick={handleStop}>■ Interrupt</button>
        )}

        {lastError && <span className="tf-badge tf-badge-error">{lastError}</span>}

        <button className="tf-btn tf-btn-danger"
          style={{ opacity: selectedNodeId ? 1 : 0.4, cursor: selectedNodeId ? 'pointer' : 'not-allowed' }}
          disabled={!selectedNodeId}
          onClick={onDeleteSelected}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Delete
        </button>

        {/* Editor toggle */}
        <button className="tf-btn tf-btn-ghost p-1.5" onClick={toggleEditor}
          style={{ color: editorOpen ? 'var(--accent)' : 'var(--text-secondary)' }} title="Toggle Editor Panel">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="9" y1="3" x2="9" y2="21" />
          </svg>
        </button>

        {/* Console toggle */}
        <button className="tf-btn tf-btn-ghost p-1.5" onClick={toggleConsole}
          style={{ color: consoleOpen ? 'var(--accent)' : 'var(--text-secondary)' }} title="Toggle Console (Ctrl+`)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 17 10 11 4 5" /><line x1="12" y1="19" x2="20" y2="19" />
          </svg>
        </button>
      </div>
    </header>
  );
}

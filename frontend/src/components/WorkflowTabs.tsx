import { useState, useRef, useEffect } from 'react';
import { useWorkflowTabs } from '../lib/workflow-tabs';

/* ═══════════════════════════════════════════════════════════════════════════
   WorkflowTabs — ComfyUI-style workflow tab bar
   Multiple workflows open simultaneously, switch by clicking tabs.
   ═══════════════════════════════════════════════════════════════════════════ */

interface WorkflowTabsProps {
  onLoadWorkflow?: (tabId: string) => void;
  onSaveWorkflow?: (tabId: string) => void;
}

export default function WorkflowTabs({ onLoadWorkflow, onSaveWorkflow }: WorkflowTabsProps) {
  const { tabs, activeTabId, createTab, closeTab, setActiveTab, renameTab } = useWorkflowTabs();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const initializedRef = useRef(false);

  // Create initial tab on first mount
  useEffect(() => {
    if (!initializedRef.current && tabs.length === 0) {
      createTab('Untitled');
      initializedRef.current = true;
    }
  }, [tabs.length, createTab]);

  const handleDoubleClick = (tab: { id: string; name: string }) => {
    setEditingId(tab.id);
    setDraftName(tab.name);
  };

  const commitRename = () => {
    if (editingId && draftName.trim()) {
      renameTab(editingId, draftName.trim());
    }
    setEditingId(null);
  };

  const handleClose = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    closeTab(id);
  };

  return (
    <div className="flex items-center h-8 tf-bg-panel overflow-x-auto" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`flex items-center gap-1.5 px-3 h-full cursor-pointer transition-colors text-xs ${
            tab.isActive ? 'tf-bg-base' : 'tf-bg-elevated'
          }`}
          style={{
            borderRight: '1px solid var(--border-subtle)',
            color: tab.isActive ? 'var(--text-primary)' : 'var(--text-muted)',
            minWidth: 100,
            maxWidth: 180,
          }}
          onClick={() => { setActiveTab(tab.id); onLoadWorkflow?.(tab.id); }}
          onDoubleClick={() => handleDoubleClick(tab)}
        >
          {editingId === tab.id ? (
            <input
              autoFocus
              className="bg-transparent border-none outline-none text-xs flex-1"
              style={{ color: 'var(--text-primary)', width: '100%' }}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditingId(null); }}
            />
          ) : (
            <span className="truncate flex-1">{tab.name}</span>
          )}
          <button
            className="opacity-0 group-hover:opacity-100 hover:opacity-100 flex items-center justify-center w-4 h-4 rounded hover:bg-[var(--bg-hover)] transition-opacity"
            style={{ opacity: tabs.length > 1 ? 0.4 : 0 }}
            onClick={(e) => handleClose(e, tab.id)}
            title="Close tab"
          >
            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
      ))}
      <button
        className="flex items-center justify-center w-8 h-full transition-colors"
        style={{ color: 'var(--text-muted)' }}
        onClick={() => createTab()}
        title="New Workflow (Ctrl+N)"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
      </button>
    </div>
  );
}
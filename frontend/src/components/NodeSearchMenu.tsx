import { useState, useMemo, useRef, useEffect } from 'react';
import { STATIC_NODES } from './canvas/nodeRegistry';

/* ═══════════════════════════════════════════════════════════════════════════
   NodeSearchMenu — Opens on double-click on canvas
   Replaces the old right-click context menu for adding nodes.
   Features: fuzzy search, keyboard navigation, recent nodes.
   ═══════════════════════════════════════════════════════════════════════════ */

interface NodeSearchMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onSelect: (nodeType: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Data: 'var(--node-data)',
  Architectures: 'var(--node-model)',
  Training: 'var(--node-training)',
  Evaluation: 'var(--node-eval)',
  Utility: 'var(--node-utility)',
  Variables: 'var(--node-custom)',
};

const RECENT_KEY = 'trainflow_recent_nodes';

function getRecentNodes(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}

function addRecentNode(type: string) {
  const recent = getRecentNodes().filter(t => t !== type);
  recent.unshift(type);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 5)));
}

export default function NodeSearchMenu({ x, y, onClose, onSelect }: NodeSearchMenuProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Click outside to close
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, [onClose]);

  const filtered = useMemo(() => {
    const allNodes = STATIC_NODES.map(n => ({
      type: n.type,
      name: n.title,
      category: n.category.split('/')[0] || 'Other',
    }));

    if (!query) {
      // Show recent nodes first, then all
      const recent = getRecentNodes();
      const recentNodes = recent
        .map(t => allNodes.find(n => n.type === t))
        .filter(Boolean);
      const otherNodes = allNodes.filter(n => !recent.includes(n.type));
      return [...recentNodes, ...otherNodes];
    }

    const q = query.toLowerCase();
    return allNodes.filter(n =>
      n.name.toLowerCase().includes(q) ||
      n.type.toLowerCase().includes(q) ||
      n.category.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => { setSelectedIdx(0); }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      addRecentNode(filtered[selectedIdx].type);
      onSelect(filtered[selectedIdx].type);
      onClose();
    }
  };

  // Position menu near the double-click but keep it on screen
  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: Math.min(x, window.innerWidth - 320),
    top: Math.min(y, window.innerHeight - 400),
    width: 300,
    maxHeight: 400,
    zIndex: 9999,
  };

  return (
    <div ref={menuRef} className="tf-bg-elevated rounded-lg shadow-lg overflow-hidden" style={menuStyle}>
      {/* Search input */}
      <div className="px-3 py-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search nodes..."
            className="flex-1 bg-transparent text-xs outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-xs" style={{ color: 'var(--text-muted)' }}>✕</button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="overflow-y-auto" style={{ maxHeight: 340 }}>
        {filtered.length === 0 && (
          <div className="px-3 py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            No nodes matching "{query}"
          </div>
        )}
        {filtered.map((node, i) => {
          const color = CATEGORY_COLORS[node!.category] || 'var(--node-utility)';
          const isRecent = !query && i < getRecentNodes().length;
          return (
            <button
              key={node!.type}
              className="flex items-center gap-2 w-full px-3 py-2 text-left text-xs transition-colors"
              style={{
                background: i === selectedIdx ? 'var(--bg-hover)' : 'transparent',
                color: 'var(--text-primary)',
              }}
              onMouseEnter={() => setSelectedIdx(i)}
              onClick={() => { addRecentNode(node!.type); onSelect(node!.type); onClose(); }}
            >
              <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
              <span className="flex-1 font-medium">{node!.name}</span>
              {isRecent && <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>recent</span>}
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{node!.category}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
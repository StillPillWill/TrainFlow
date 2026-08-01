import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { STATIC_NODES } from './nodeRegistry';

const CUSTOM_NODES_KEY = 'trainflow_custom_nodes';
interface SavedNodeDef {
  id: string;
  name: string;
  category: string;
  description: string;
}
interface MenuItem {
  label: string;
  type: string;
  category: string;
}

export interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onAddNode: (type: string, x: number, y: number) => void;
  hasSelection?: boolean;
  onDeleteSelected?: () => void;
  /** ID of the node under the cursor (null if right-clicked on empty canvas) */
  rightClickedNodeId?: string | null;
  /** Name of the node under the cursor for display */
  rightClickedNodeName?: string | null;
  /** Is partial execution currently in progress? */
  isExecuting?: boolean;
  /** Callback: Run This Node (upstream) */
  onRunThisNode?: (nodeId: string) => void;
  /** Callback: Run From Here (downstream) */
  onRunFromHere?: (nodeId: string) => void;
  /** Callback: Stop execution */
  onStopExecution?: () => void;
  /** Callback: Encapsulate selected nodes into a group node */
  onEncapsulate?: () => void;
  /** Callback: Decapsulate a group node back into individual nodes */
  onDecapsulate?: (nodeId: string) => void;
  /** Callback: Save encapsulated group as a custom node */
  onSaveAsNode?: () => void;
}

export default function ContextMenu({
  x, y, onClose, onAddNode,
  hasSelection = false, onDeleteSelected,
  rightClickedNodeId = null,
  rightClickedNodeName = null,
  isExecuting = false,
  onRunThisNode, onRunFromHere, onStopExecution,
  onEncapsulate, onDecapsulate, onSaveAsNode,
}: ContextMenuProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Load custom nodes from localStorage
  const customNodes = useMemo(() => {
    try {
      const stored = localStorage.getItem(CUSTOM_NODES_KEY);
      if (stored) {
        const nodes: SavedNodeDef[] = JSON.parse(stored);
        return nodes.map(n => ({
          label: n.name,
          type: `Custom/${n.name}`,
          category: 'Custom',
        }));
      }
    } catch { /* ignore parse errors */ }
    return [];
  }, [search]); // re-read when search changes to pick up new custom nodes

  // Group nodes by category (static + custom)
  const categories = useMemo(() => {
    const grouped: Record<string, MenuItem[]> = {};
    for (const node of STATIC_NODES) {
      if (!grouped[node.category]) grouped[node.category] = [];
      grouped[node.category].push({
        label: node.title,
        type: node.type,
        category: node.category,
      });
    }
    // Append custom nodes under "Custom" category
    if (customNodes.length > 0) {
      if (!grouped['Custom']) grouped['Custom'] = [];
      grouped['Custom'].push(...customNodes);
    }
    return grouped;
  }, [customNodes]);

  // Filter by search
  const filtered = useMemo(() => {
    if (!search) return categories;
    const q = search.toLowerCase();
    const result: Record<string, MenuItem[]> = {};
    for (const [cat, nodes] of Object.entries(categories)) {
      const matching = nodes.filter(n =>
        n.label.toLowerCase().includes(q) || n.type.toLowerCase().includes(q)
      );
      if (matching.length > 0) result[cat] = matching;
    }
    return result;
  }, [search, categories]);

  const showNodeOptions = rightClickedNodeId !== null;

  // Close on click outside
  useEffect(() => {
    const handler = (e: PointerEvent) => {
      if (overlayRef.current && e.target === overlayRef.current) {
        onClose();
      }
    };
    document.addEventListener('pointerdown', handler);
    inputRef.current?.focus();
    return () => document.removeEventListener('pointerdown', handler);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSelectAll = useCallback(() => {
    try {
      const lgCanvas = (window as any).__tf_lg_canvas;
      const graph = lgCanvas?.graph;
      if (!graph) return;
      const nodes = graph._nodes;
      if (!nodes) return;
      lgCanvas.selectNodes(nodes);
      lgCanvas.setDirty(true, true);
    } catch (e) {
      console.warn('[ContextMenu] Select all failed:', e);
    }
    onClose();
  }, [onClose]);

  return (
    <>
    {/* Transparent overlay to catch outside clicks */}
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40"
      style={{ background: 'transparent' }}
      onPointerDown={(e) => { if (e.target === overlayRef.current) onClose(); }}
    />
    <div
      ref={menuRef}
      className="fixed z-50 min-w-[240px] max-h-[400px] overflow-hidden flex flex-col"
      style={{
        left: x,
        top: y,
        background: '#2a2a2e',
        border: '1px solid #3a3a40',
        borderRadius: '6px',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)',
      }}
    >
      {/* Node execution options (shown when right-clicking a node) */}
      {showNodeOptions && (
        <div className="p-2" style={{ borderBottom: '1px solid #3a3a40' }}>
          <div className="flex items-center gap-2 px-2 mb-1.5">
            <span style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase' }}>Node:</span>
            <span style={{ color: '#e8e8e8', fontSize: 11, fontWeight: 600 }}>{rightClickedNodeName}</span>
          </div>
          {/* Run This Node — upstream */}
          {!isExecuting && (
            <button
              onClick={() => { onRunThisNode?.(rightClickedNodeId!); onClose(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
              style={{ color: '#51cf66', background: 'transparent', border: 'none' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>Run This Node</span>
              <span style={{ color: '#666', fontSize: 10, marginLeft: 'auto' }}>upstream</span>
            </button>
          )}
          {/* Run From Here — downstream */}
          {!isExecuting && (
            <button
              onClick={() => { onRunFromHere?.(rightClickedNodeId!); onClose(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
              style={{ color: '#4a9eff', background: 'transparent', border: 'none' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
                <line x1="19" y1="3" x2="19" y2="21" />
              </svg>
              <span>Run From Here</span>
              <span style={{ color: '#666', fontSize: 10, marginLeft: 'auto' }}>downstream</span>
            </button>
          )}
          {/* Stop execution */}
          {isExecuting && onStopExecution && (
            <button
              onClick={() => { onStopExecution(); onClose(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
              style={{ color: '#ff6b6b', background: 'transparent', border: 'none' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="4" y="4" width="16" height="16" rx="2" />
              </svg>
              <span>Stop Execution</span>
            </button>
          )}
          {/* Encapsulate: turn selected nodes into a group node */}
          {hasSelection && (
            <button
              onClick={() => { onEncapsulate?.(); onClose(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
              style={{ color: '#b197fc', background: 'transparent', border: 'none' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
              </svg>
              <span>Encapsulate</span>
              <span style={{ color: '#666', fontSize: 10, marginLeft: 'auto' }}>group</span>
            </button>
          )}
          {/* Save as Custom Node: save encapsulated group as a reusable node */}
          {hasSelection && onSaveAsNode && (
            <button
              onClick={() => { onSaveAsNode(); onClose(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
              style={{ color: '#51cf66', background: 'transparent', border: 'none' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              <span>Save as Node</span>
              <span style={{ color: '#666', fontSize: 10, marginLeft: 'auto' }}>custom</span>
            </button>
          )}
          {/* Decapsulate: expand a group node back into individual nodes */}
          {rightClickedNodeId && onDecapsulate && (
            <button
              onClick={() => { onDecapsulate(rightClickedNodeId!); onClose(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
              style={{ color: '#ffd43b', background: 'transparent', border: 'none' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              <span>Decapsulate</span>
              <span style={{ color: '#666', fontSize: 10, marginLeft: 'auto' }}>expand</span>
            </button>
          )}
        </div>
      )}

      {/* Quick actions (always shown) */}
      <div className="p-2" style={{ borderBottom: showNodeOptions ? 'none' : '1px solid #3a3a40' }}>
        {/* Delete Selected */}
        {hasSelection && onDeleteSelected && (
          <button
            onClick={() => { onDeleteSelected(); onClose(); }}
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
            style={{ color: '#f87171', background: 'transparent', border: 'none' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span>Delete Selected</span>
          </button>
        )}
        {/* Select All */}
        <button
          onClick={handleSelectAll}
          className="flex w-full items-center gap-2 rounded px-2 py-1.5 mb-1 text-xs transition-colors"
          style={{ color: '#e8e8e8', background: 'transparent', border: 'none' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><path d="M9 12l2 2 4-4" />
          </svg>
          <span>Select All</span>
        </button>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search nodes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded px-2 py-1 text-xs outline-none"
          style={{ background: '#1a1a1e', border: '1px solid #3a3a40', color: '#e8e8e8' }}
        />
      </div>

      {/* Node list */}
      <div className="overflow-y-auto flex-1">
        {Object.entries(filtered).map(([category, nodes]) => (
          <div key={category}>
            <button
              onClick={() => setSelectedCategory(selectedCategory === category ? null : category)}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-semibold uppercase"
              style={{ color: '#aaaaaa', background: 'transparent', border: 'none' }}
            >
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{
                  background: category === 'Custom' ? '#b197fc' : '#555',
                }}
              />
              <span>{category}</span>
              <span className="ml-auto text-[10px]">{nodes.length}</span>
            </button>
            {(selectedCategory === category || search) && nodes.map((node) => (
              <button
                key={node.type}
                onClick={() => {
                  onAddNode(node.type, x, y);
                  onClose();
                }}
                className="flex w-full items-center gap-2 px-4 py-1.5 text-left text-xs transition-colors"
                style={{ color: '#e8e8e8', background: 'transparent', border: 'none' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#333338'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <span className="flex-1">{node.label}</span>
                <span style={{ color: '#666', fontSize: 10 }}>{node.type}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
    </>
  );
}

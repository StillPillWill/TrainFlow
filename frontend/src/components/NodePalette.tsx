import { useState, useMemo } from 'react';
import NodeCreatorModal, { SavedNodeDef } from './NodeCreatorModal';
import { registerCustomNode } from './canvas/nodeRegistry';
import { STATIC_NODES } from './canvas/nodeRegistry';

interface NodeDef { type: string; name: string; description: string; }
interface CategoryDef { id: string; label: string; color: string; nodes: NodeDef[]; }

function buildCategories(): CategoryDef[] {
  const catMap = new Map<string, NodeDef[]>();
  for (const node of STATIC_NODES) {
    const group = node.category.split('/')[0] || 'Other';
    if (!catMap.has(group)) catMap.set(group, []);
    catMap.get(group)!.push({ type: node.type, name: node.title, description: node.category });
  }
  const colorMap: Record<string, string> = { Data: 'var(--node-data)', Architectures: 'var(--node-model)', Training: 'var(--node-training)', Evaluation: 'var(--node-eval)', Utility: 'var(--node-utility)', Variables: 'var(--node-custom)', Custom: 'var(--node-custom)' };
  const order = ['Data', 'Architectures', 'Training', 'Evaluation', 'Utility', 'Variables'];
  const result: CategoryDef[] = [];
  for (const id of order) {
    if (catMap.has(id)) result.push({ id, label: id, color: colorMap[id] || '#7f8c8d', nodes: catMap.get(id)! });
  }
  for (const [id, nodes] of catMap) {
    if (!order.includes(id)) result.push({ id, label: id, color: colorMap[id] || 'var(--node-custom)', nodes });
  }
  return result;
}

const STORAGE_KEY = 'trainflow_custom_nodes';
function loadCustomNodes(): SavedNodeDef[] { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; } }
function saveCustomNodes(nodes: SavedNodeDef[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(nodes)); }

export default function NodePalette() {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [customNodes, setCustomNodes] = useState<SavedNodeDef[]>(loadCustomNodes);
  const [showCreator, setShowCreator] = useState(false);
  const [editNode, setEditNode] = useState<SavedNodeDef | null>(null);
  const [myNodesCollapsed, setMyNodesCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => buildCategories(), []);

  const filteredCategories = useMemo(() => {
    if (!searchQuery) return categories;
    const q = searchQuery.toLowerCase();
    return categories.map(cat => ({ ...cat, nodes: cat.nodes.filter(n => n.name.toLowerCase().includes(q) || n.type.toLowerCase().includes(q)) })).filter(cat => cat.nodes.length > 0);
  }, [categories, searchQuery]);

  const filteredCustomNodes = useMemo(() => {
    if (!searchQuery) return customNodes;
    const q = searchQuery.toLowerCase();
    return customNodes.filter(n => n.name.toLowerCase().includes(q));
  }, [customNodes, searchQuery]);

  const onDragStart = (e: React.DragEvent<HTMLDivElement>, nodeType: string) => {
    e.dataTransfer.setData('application/x-comfy-node-type', nodeType);
    e.dataTransfer.setData('text/plain', nodeType);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleSaveNode = (nodeDef: SavedNodeDef) => {
    const existing = customNodes.findIndex(n => n.id === nodeDef.id);
    const next = existing >= 0 ? [...customNodes].map((n, i) => i === existing ? nodeDef : n) : [...customNodes, nodeDef];
    setCustomNodes(next);
    saveCustomNodes(next);
    registerCustomNode(nodeDef);
  };

  return (
    <div className="flex flex-col shrink-0 overflow-hidden h-full select-none tf-bg-panel" style={{ width: 260, borderRight: '1px solid var(--border-subtle)' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <span className="text-sm font-bold tf-text-primary">Node Library</span>
        <button onClick={() => { setEditNode(null); setShowCreator(true); }} className="tf-btn tf-btn-primary text-[10px] px-2 py-0.5">
          + Create
        </button>
      </div>

      {/* Search */}
      <div className="px-3 py-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="flex items-center gap-2 rounded px-2 py-1 tf-bg-input" style={{ border: '1px solid var(--border-default)' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search nodes..." className="w-full bg-transparent text-xs outline-none tf-text-primary" />
          {searchQuery && <button onClick={() => setSearchQuery('')} className="text-xs tf-text-muted">✕</button>}
        </div>
      </div>

      {/* Nodes */}
      <div className="flex-1 overflow-y-auto py-1">
        {filteredCategories.map((cat) => {
          const isCollapsed = !!collapsed[cat.id];
          return (
            <div key={cat.id}>
              <button
                onClick={() => setCollapsed((p) => ({ ...p, [cat.id]: !p[cat.id] }))}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider tf-hover"
                style={{ color: 'var(--text-secondary)', borderLeft: `3px solid ${cat.color}` }}
              >
                <span className="flex-1">{cat.label}</span>
                <span className="text-[10px] tf-text-muted mr-1">{cat.nodes.length}</span>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" style={{ transform: isCollapsed ? 'rotate(0deg)' : 'rotate(90deg)', transition: 'transform 0.15s' }}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
              {!isCollapsed && cat.nodes.map((node) => (
                <div
                  key={node.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, node.type)}
                  className="flex items-center gap-2 cursor-grab px-4 py-2 text-xs tf-hover"
                  style={{ color: 'var(--text-primary)' }}
                  title={`${node.name}\n${node.type}\nCategory: ${cat.label}`}
                >
                  <span className="inline-block h-1.5 w-1.5 rounded-full shrink-0" style={{ background: cat.color }} />
                  <span className="flex-1 font-medium">{node.name}</span>
                </div>
              ))}
            </div>
          );
        })}

        {filteredCustomNodes.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', marginTop: 4 }}>
            <button
              onClick={() => setMyNodesCollapsed(!myNodesCollapsed)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider tf-hover"
              style={{ color: 'var(--node-custom)', borderLeft: '3px solid var(--node-custom)' }}
            >
              <span className="flex-1">My Nodes</span>
              <span className="text-[10px] tf-text-muted mr-1">{filteredCustomNodes.length}</span>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" style={{ transform: myNodesCollapsed ? 'rotate(0deg)' : 'rotate(90deg)', transition: 'transform 0.15s' }}>
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            {!myNodesCollapsed && filteredCustomNodes.map((node) => (
              <div key={node.id} draggable onDragStart={(e) => onDragStart(e, `Custom/${node.name}`)} className="flex items-center gap-2 cursor-grab px-4 py-2 text-xs tf-hover group" style={{ color: 'var(--text-primary)' }}>
                <span className="inline-block h-1.5 w-1.5 rounded-full shrink-0" style={{ background: 'var(--node-custom)' }} />
                <span className="flex-1 font-medium">{node.name}</span>
                <button onClick={(e) => { e.stopPropagation(); setEditNode(node); setShowCreator(true); }} className="opacity-0 group-hover:opacity-100 tf-text-muted hover:tf-text-primary text-[10px] px-0.5" title="Edit">✎</button>
                <button onClick={(e) => { e.stopPropagation(); const next = customNodes.filter(n => n.id !== node.id); setCustomNodes(next); saveCustomNodes(next); }} className="opacity-0 group-hover:opacity-100 tf-text-muted hover:text-red-400 text-[10px] px-0.5" title="Delete">✕</button>
              </div>
            ))}
          </div>
        )}

        {searchQuery && filteredCategories.length === 0 && filteredCustomNodes.length === 0 && (
          <div className="flex items-center justify-center py-8 tf-text-muted" style={{ fontSize: 11 }}>No nodes matching "{searchQuery}"</div>
        )}
      </div>

      {showCreator && <NodeCreatorModal onClose={() => { setShowCreator(false); setEditNode(null); }} onSave={handleSaveNode} editNode={editNode} />}
    </div>
  );
}

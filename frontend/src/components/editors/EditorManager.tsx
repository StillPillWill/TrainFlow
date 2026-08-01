import { useCallback, useMemo } from 'react';
import { useEditorStore } from '../../lib/editor-store';
import SettingsTab from './SettingsTab';

/* ═══════════════════════════════════════════════════════════════════════════
   EditorManager — Unified editing panel
   Replaces PropertyPanel with a multi-mode editor that adapts to context.
   ═══════════════════════════════════════════════════════════════════════════ */

interface EditorManagerProps {
  node: any | null;
  onClose: () => void;
}

export default function EditorManager({ node, onClose }: EditorManagerProps) {
  const { isOpen, mode, setMode, width, setWidth } = useEditorStore();

  const tabs = useMemo(() => [
    { id: 'properties' as const, label: 'Properties', icon: '⚙' },
    { id: 'code' as const, label: 'Code', icon: '⟨/⟩' },
    { id: 'settings' as const, label: 'Settings', icon: '🔧' },
  ], []);

  if (!isOpen || !node) return null;

  return (
    <div
      className="fixed top-12 right-0 bottom-0 flex flex-col z-40 tf-bg-panel"
      style={{
        width,
        borderLeft: '1px solid var(--border-subtle)',
        boxShadow: '-4px 0 20px rgba(0, 0, 0, 0.4)',
        transition: 'width 0.2s ease',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 shrink-0 tf-bg-elevated" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold tf-text-primary truncate">{node.type || 'Node'}</span>
          <span className="tf-text-muted" style={{ fontSize: 11 }}>#{node.id}</span>
        </div>
        <div className="flex items-center gap-1">
          {/* Resize handle */}
          <div
            className="w-1 h-6 rounded cursor-col-resize hover:bg-[var(--accent)] transition-colors"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = width;
              const onMove = (ev: MouseEvent) => {
                const delta = startX - ev.clientX;
                setWidth(startWidth + delta);
              };
              const onUp = () => {
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
              };
              window.addEventListener('mousemove', onMove);
              window.addEventListener('mouseup', onUp);
            }}
          />
          <button onClick={onClose} className="tf-btn tf-btn-ghost p-1" title="Close (Esc)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex shrink-0" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setMode(tab.id)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors flex-1 justify-center"
            style={{
              color: mode === tab.id ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: mode === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
              background: mode === tab.id ? 'var(--accent-muted)' : 'transparent',
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {mode === 'properties' && <PropertiesTab node={node} />}
        {mode === 'code' && <CodeTab node={node} />}
        {mode === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}

/* ── Properties Tab ──────────────────────────────────────────────────── */

function PropertiesTab({ node }: { node: any }) {
  const properties = useMemo(() => {
    if (!node) return [];
    const props: { name: string; type: string; value: any; options?: any }[] = [];
    if (node.properties) {
      Object.keys(node.properties).forEach((key) => {
        const val = node.properties[key];
        const widget = node.widgets?.find((w: any) => w.name === key);
        props.push({ name: key, type: widget?.type || typeof val, value: val, options: widget?.options });
      });
    }
    if (node.widgets) {
      const existing = new Set(props.map((p) => p.name));
      node.widgets.forEach((w: any) => {
        if (!existing.has(w.name)) {
          props.push({ name: w.name, type: w.type, value: w.value, options: w.options });
        }
      });
    }
    return props;
  }, [node]);

  const handleChange = (name: string, value: any) => {
    try {
      node.setProperty(name, value);
      if (node.graph) node.graph.setDirty(true, true);
    } catch (err) {
      console.error('[EditorManager] Error setting property:', err);
    }
  };

  return (
    <div className="p-3 space-y-3">
      {properties.length === 0 ? (
        <div className="text-center py-8 tf-text-muted" style={{ fontSize: 12 }}>No editable properties</div>
      ) : (
        properties.map((prop) => (
          <PropertyField key={prop.name} prop={prop} onChange={(v) => handleChange(prop.name, v)} />
        ))
      )}
    </div>
  );
}

function PropertyField({ prop, onChange }: { prop: { name: string; type: string; value: any; options?: any }; onChange: (v: any) => void }) {
  switch (prop.type) {
    case 'text':
    case 'string':
      return (
        <div>
          <label className="block text-xs font-medium tf-text-secondary mb-1 uppercase tracking-wider" style={{ fontSize: 10 }}>{prop.name}</label>
          <input type="text" className="tf-input" value={prop.value ?? ''} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
    case 'number':
    case 'int':
    case 'float':
      return (
        <div>
          <label className="block text-xs font-medium tf-text-secondary mb-1 uppercase tracking-wider" style={{ fontSize: 10 }}>{prop.name}</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={prop.options?.min ?? 0}
              max={prop.options?.max ?? 100}
              step={prop.options?.step ?? 1}
              value={prop.value ?? 0}
              onChange={(e) => onChange(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <input
              type="number"
              className="tf-input w-20 text-center"
              value={prop.value ?? 0}
              min={prop.options?.min}
              max={prop.options?.max}
              step={prop.options?.step ?? 1}
              onChange={(e) => onChange(Number(e.target.value))}
            />
          </div>
        </div>
      );
    case 'combo':
    case 'dropdown':
    case 'enum':
      const options: string[] = prop.options?.values || prop.options || [];
      return (
        <div>
          <label className="block text-xs font-medium tf-text-secondary mb-1 uppercase tracking-wider" style={{ fontSize: 10 }}>{prop.name}</label>
          <select className="tf-input" value={prop.value ?? ''} onChange={(e) => onChange(e.target.value)}>
            {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        </div>
      );
    case 'toggle':
    case 'boolean':
      return (
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium tf-text-secondary uppercase tracking-wider" style={{ fontSize: 10 }}>{prop.name}</label>
          <button
            type="button"
            className={`relative w-9 h-5 rounded-full transition-colors ${prop.value ? 'bg-[var(--accent)]' : 'bg-[var(--bg-active)]'}`}
            onClick={() => onChange(!prop.value)}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${prop.value ? 'translate-x-4' : ''}`}
            />
          </button>
        </div>
      );
    default:
      return (
        <div>
          <label className="block text-xs font-medium tf-text-secondary mb-1 uppercase tracking-wider" style={{ fontSize: 10 }}>{prop.name}</label>
          <input type="text" className="tf-input" value={String(prop.value ?? '')} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
  }
}

/* ── Code Tab ────────────────────────────────────────────────────────── */

function CodeTab({ node }: { node: any }) {
  const code = useMemo(() => {
    if (!node) return '';
    // Show node source code if available
    return `# Node: ${node.type || 'Unknown'}\n# ID: ${node.id}\n# Properties: ${JSON.stringify(node.properties, null, 2)}\n\n# Double-click to edit node source code\n# This is a read-only view of the node definition`;
  }, [node]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-3 py-1.5 shrink-0" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <span className="text-xs tf-text-muted">Python</span>
        <span className="text-xs tf-text-muted">{code.split('\n').length} lines</span>
      </div>
      <pre
        className="flex-1 overflow-auto p-3 text-xs font-mono tf-text-primary"
        style={{ background: 'var(--bg-input)', tabSize: 4 }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

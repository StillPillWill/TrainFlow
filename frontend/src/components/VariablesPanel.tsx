import { useState } from 'react';
import { useAppStore } from '../lib/state-store';

export default function VariablesPanel() {
  const [collapsed, setCollapsed] = useState(false);
  const variables = useAppStore((s) => s.variables);
  const addVariable = useAppStore((s) => s.addVariable);
  const removeVariable = useAppStore((s) => s.removeVariable);
  const updateVariable = useAppStore((s) => s.updateVariable);
  const setVariableValue = useAppStore((s) => s.setVariableValue);

  const coerce = (v: string, type: 'number' | 'string' | 'boolean'): string | number | boolean => {
    if (type === 'number') return Number(v) || 0;
    if (type === 'boolean') return v === 'true';
    return v;
  };

  return (
    <div className="flex flex-col gap-0.5 p-2 text-xs tf-text-primary">
      <div className="tf-panel-section">
        <button
          className="flex w-full items-center justify-between px-3 py-2 font-semibold uppercase tracking-wider tf-text-secondary"
          style={{ fontSize: 11, borderBottom: collapsed ? 'none' : '1px solid var(--border-subtle)' }}
          onClick={() => setCollapsed((c) => !c)}
        >
          <span className="flex items-center gap-2">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
            Variables
          </span>
          <span>{collapsed ? '▶' : '▼'}</span>
        </button>

        {!collapsed && (
          <div className="px-3 py-2 space-y-2">
            {variables.length === 0 && (
              <div className="tf-text-muted" style={{ fontSize: 11 }}>No variables defined</div>
            )}

            {variables.map((v) => (
              <div key={v.id} className="rounded p-2 space-y-1.5 tf-bg-input" style={{ border: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center justify-between gap-1">
                  <input className="flex-1 tf-input" value={v.name} onChange={(e) => updateVariable(v.id, { name: e.target.value })} placeholder="variable_name" />
                  <button onClick={() => removeVariable(v.id)} className="flex h-5 w-5 items-center justify-center rounded text-xs tf-text-muted hover:text-red-400" title="Delete variable">✕</button>
                </div>
                <div className="flex items-center gap-1">
                  <span className="tf-text-secondary" style={{ fontSize: 11, width: 40 }}>Type</span>
                  <select className="flex-1 tf-input" value={v.type} onChange={(e) => { const t = e.target.value as 'number' | 'string' | 'boolean'; const val = coerce(String(v.value), t); updateVariable(v.id, { type: t, value: val, defaultValue: val }); }}>
                    <option value="number">number</option>
                    <option value="string">string</option>
                    <option value="boolean">boolean</option>
                  </select>
                </div>
                <div className="flex items-center gap-1">
                  <span className="tf-text-secondary" style={{ fontSize: 11, width: 40 }}>Default</span>
                  {v.type === 'boolean' ? (
                    <select className="flex-1 tf-input" value={String(v.defaultValue)} onChange={(e) => { const val = e.target.value === 'true'; updateVariable(v.id, { defaultValue: val }); setVariableValue(v.id, val); }}>
                      <option value="true">true</option>
                      <option value="false">false</option>
                    </select>
                  ) : (
                    <input className="flex-1 tf-input" type={v.type === 'number' ? 'number' : 'text'} value={String(v.defaultValue)} onChange={(e) => updateVariable(v.id, { defaultValue: coerce(e.target.value, v.type) })} />
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <span style={{ color: 'var(--accent)', fontSize: 11, width: 40 }}>Value</span>
                  {v.type === 'boolean' ? (
                    <select className="flex-1 tf-input" style={{ borderColor: 'var(--accent)' }} value={String(v.value)} onChange={(e) => setVariableValue(v.id, e.target.value === 'true')}>
                      <option value="true">true</option>
                      <option value="false">false</option>
                    </select>
                  ) : (
                    <input className="flex-1 tf-input" style={{ borderColor: 'var(--accent)' }} type={v.type === 'number' ? 'number' : 'text'} value={String(v.value)} onChange={(e) => setVariableValue(v.id, coerce(e.target.value, v.type))} />
                  )}
                </div>
              </div>
            ))}

            <button onClick={() => addVariable({ name: 'new_var', type: 'number', defaultValue: 0, value: 0 })} className="flex w-full items-center justify-center rounded py-1.5 text-xs font-medium tf-btn tf-btn-ghost" style={{ border: '1px dashed var(--border-default)', color: 'var(--accent)' }}>
              + Add Variable
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

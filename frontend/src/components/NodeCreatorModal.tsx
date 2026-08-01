import { useState, useMemo } from 'react';
import PythonCodeEditor from './PythonCodeEditor';
import { validateNodeCode, type ValidationError } from './nodeValidation';

// ── Types ────────────────────────────────────────────────────────────────────

interface NodeIO {
  name: string;
  type: string;
}

interface NodeProperty {
  name: string;
  type: 'combo' | 'number' | 'text' | 'toggle';
  default: string | number | boolean;
  options?: string[];
}

interface NodeCreatorModalProps {
  onClose: () => void;
  onSave: (nodeDef: SavedNodeDef) => void;
  editNode?: SavedNodeDef | null;
}

export interface SavedNodeDef {
  id: string;
  name: string;
  category: string;
  description: string;
  inputs: NodeIO[];
  outputs: NodeIO[];
  properties: NodeProperty[];
  code: string;
  createdAt: number;
}

// ── Default boilerplate ──────────────────────────────────────────────────────

function generateBoilerplate(name: string, inputs: NodeIO[], outputs: NodeIO[]): string {
  const safeName = name.replace(/[^a-zA-Z0-9]/g, '_');
  const inputsStr = inputs.map(i => `    "${i.name}": "${i.type}"`).join(',\n') || '    # "input_name": "Type"';
  const outputsStr = outputs.map(o => `"${o.type}"`).join(', ') || '"Any"';
  const outputNamesStr = outputs.map(o => `"${o.name}"`).join(', ') || '"output"';

  return `"""Custom node: ${name}"""
from trainflow.nodes.base import TrainFlowNode


class ${safeName}(TrainFlowNode):
    NODE_NAME = "${name}"
    CATEGORY = "Custom"
    INPUT_TYPES = {
${inputsStr}
    }
    RETURN_TYPES = (${outputsStr},)
    RETURN_NAMES = (${outputNamesStr},)
    FUNCTION = "run"

    def __init__(self):
        super().__init__()

    def run(self, **kwargs):
        """Execute the node logic."""
        # TODO: Implement node logic
        return kwargs.get("${outputs[0]?.name || 'input'}") if kwargs else None
`;
}

// ── Live Preview Component ───────────────────────────────────────────────────

function NodePreview({ name, category, inputs, outputs, properties }: {
  name: string; category: string; inputs: NodeIO[]; outputs: NodeIO[]; properties: NodeProperty[];
}) {
  const categoryColors: Record<string, string> = {
    Data: '#4a9eff', Model: '#ff6b6b', Training: '#51cf66',
    Evaluation: '#ffd43b', Utility: '#868e96', Custom: '#b197fc',
  };
  const color = categoryColors[category] || '#868e96';
  const maxSlots = Math.max(inputs.length, outputs.length, 1);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-xs text-gray-500 uppercase tracking-wider">Live Preview</div>
      <div
        style={{
          background: '#2a2a2e', border: `2px solid ${color}`, borderRadius: 8,
          width: 220, minHeight: 60 + maxSlots * 24, padding: 0, overflow: 'hidden',
        }}
      >
        {/* Title bar */}
        <div style={{ background: color, padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#fff' }}>
          {name || 'Node Name'}
        </div>
        {/* Body */}
        <div className="flex" style={{ minHeight: maxSlots * 24 }}>
          {/* Inputs */}
          <div className="flex-1 py-1 px-2">
            {inputs.length === 0 && <div className="text-[10px] text-gray-600 py-1">No inputs</div>}
            {inputs.map((inp, i) => (
              <div key={i} className="flex items-center gap-1 py-0.5">
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: color }} />
                <span className="text-[10px] text-gray-300">{inp.name}</span>
                <span className="text-[9px] text-gray-600 ml-auto">{inp.type}</span>
              </div>
            ))}
          </div>
          {/* Divider */}
          <div style={{ width: 1, background: '#3a3a40' }} />
          {/* Outputs */}
          <div className="flex-1 py-1 px-2 text-right">
            {outputs.length === 0 && <div className="text-[10px] text-gray-600 py-1">No outputs</div>}
            {outputs.map((out, i) => (
              <div key={i} className="flex items-center justify-end gap-1 py-0.5">
                <span className="text-[9px] text-gray-600">{out.type}</span>
                <span className="text-[10px] text-gray-300">{out.name}</span>
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: color }} />
              </div>
            ))}
          </div>
        </div>
        {/* Properties bar */}
        {properties.length > 0 && (
          <div style={{ borderTop: '1px solid #3a3a40', padding: '3px 8px' }}>
            {properties.map((p, i) => (
              <div key={i} className="flex justify-between text-[9px] text-gray-500">
                <span>{p.name}</span>
                <span>{String(p.default)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function NodeCreatorModal({ onClose, onSave, editNode }: NodeCreatorModalProps) {
  const [name, setName] = useState(editNode?.name || '');
  const [category, setCategory] = useState(editNode?.category || 'Custom');
  const [description, setDescription] = useState(editNode?.description || '');
  const [inputs, setInputs] = useState<NodeIO[]>(editNode?.inputs || []);
  const [outputs, setOutputs] = useState<NodeIO[]>(editNode?.outputs || []);
  const [properties, setProperties] = useState<NodeProperty[]>(editNode?.properties || []);
  const [code, setCode] = useState(editNode?.code || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [activeTab, setActiveTab] = useState<'config' | 'code'>('config');

  // Auto-generate code when config changes (if user hasn't customized)
  const boilerplate = useMemo(() => generateBoilerplate(name, inputs, outputs), [name, inputs, outputs]);

  const handleSave = async () => {
    if (!name.trim()) { setError('Node name is required'); return; }
    // Validate code before saving
    const codeToValidate = code.trim() || boilerplate;
    const validation = validateNodeCode(codeToValidate);
    if (validation.length > 0) {
      setValidationErrors(validation);
      setError(null);
      return;
    }
    setValidationErrors([]);
    setSaving(true);
    setError(null);

    try {
      const inputSchema: Record<string, string> = {};
      inputs.forEach(i => { inputSchema[i.name] = i.type; });
      const outputSchema: Record<string, string> = {};
      outputs.forEach(o => { outputSchema[o.name] = o.type; });

      const codeToSend = code.trim() || boilerplate;

      const res = await fetch('http://localhost:8420/agent/v1/node/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description,
          input_schema: inputSchema,
          output_schema: outputSchema,
          code: codeToSend,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `HTTP ${res.status}`);
      }

      const nodeDef: SavedNodeDef = {
        id: editNode?.id || `custom_${Date.now()}`,
        name: name.trim(),
        category,
        description,
        inputs: [...inputs],
        outputs: [...outputs],
        properties: [...properties],
        code: codeToSend,
        createdAt: editNode?.createdAt || Date.now(),
      };

      onSave(nodeDef);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save node');
    } finally {
      setSaving(false);
    }
  };

  const addInput = () => setInputs([...inputs, { name: '', type: 'Any' }]);
  const addOutput = () => setOutputs([...outputs, { name: '', type: 'Any' }]);
  const addProperty = () => setProperties([...properties, { name: '', type: 'text' as const, default: '' }]);

  const removeInput = (i: number) => setInputs(inputs.filter((_, idx) => idx !== i));
  const removeOutput = (i: number) => setOutputs(outputs.filter((_, idx) => idx !== i));
  const removeProperty = (i: number) => setProperties(properties.filter((_, idx) => idx !== i));

  const updateInput = (i: number, field: keyof NodeIO, val: string) => {
    const next = [...inputs]; next[i] = { ...next[i], [field]: val }; setInputs(next);
  };
  const updateOutput = (i: number, field: keyof NodeIO, val: string) => {
    const next = [...outputs]; next[i] = { ...next[i], [field]: val }; setOutputs(next);
  };
  const updateProperty = (i: number, field: keyof NodeProperty, val: any) => {
    const next = [...properties]; next[i] = { ...next[i], [field]: val }; setProperties(next);
  };

  const categories = ['Custom', 'Data', 'Model', 'Training', 'Evaluation', 'Utility'];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.85)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="flex flex-col"
        style={{
          background: '#1e1e22', border: '1px solid #3a3a40', borderRadius: 12,
          width: '90vw', maxWidth: 1100, height: '85vh', overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid #3a3a40' }}>
          <h2 className="text-base font-bold text-white">
            {editNode ? 'Edit Node' : 'Create Custom Node'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg px-2">✕</button>
        </div>

        {/* Body: Config + Preview side by side */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Config */}
          <div className="flex-1 overflow-y-auto p-5" style={{ borderRight: '1px solid #3a3a40' }}>
            {/* Tabs */}
            <div className="flex gap-1 mb-4">
              {(['config', 'code'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className="px-3 py-1.5 text-xs font-medium rounded"
                  style={{
                    background: activeTab === tab ? '#3a3a40' : 'transparent',
                    color: activeTab === tab ? '#e8e8e8' : '#888',
                  }}
                >
                  {tab === 'config' ? 'Configuration' : 'Python Code'}
                </button>
              ))}
            </div>

            {activeTab === 'config' ? (
              <div className="flex flex-col gap-4">
                {/* Name + Category */}
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-[11px] text-gray-400 mb-1 uppercase tracking-wider">Node Name *</label>
                    <input
                      value={name} onChange={(e) => setName(e.target.value)}
                      placeholder="MyCustomNode"
                      className="w-full rounded px-3 py-2 text-sm text-white outline-none"
                      style={{ background: '#2a2a2e', border: '1px solid #3a3a40' }}
                    />
                  </div>
                  <div style={{ width: 160 }}>
                    <label className="block text-[11px] text-gray-400 mb-1 uppercase tracking-wider">Category</label>
                    <select
                      value={category} onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded px-3 py-2 text-sm text-white outline-none"
                      style={{ background: '#2a2a2e', border: '1px solid #3a3a40' }}
                    >
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1 uppercase tracking-wider">Description</label>
                  <input
                    value={description} onChange={(e) => setDescription(e.target.value)}
                    placeholder="What does this node do?"
                    className="w-full rounded px-3 py-2 text-sm text-white outline-none"
                    style={{ background: '#2a2a2e', border: '1px solid #3a3a40' }}
                  />
                </div>

                {/* Inputs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] text-gray-400 uppercase tracking-wider">Inputs</label>
                    <button onClick={addInput} className="text-xs text-blue-400 hover:text-blue-300">+ Add</button>
                  </div>
                  {inputs.map((inp, i) => (
                    <div key={i} className="flex gap-2 mb-1.5">
                      <input
                        value={inp.name} onChange={(e) => updateInput(i, 'name', e.target.value)}
                        placeholder="name" className="flex-1 rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      />
                      <input
                        value={inp.type} onChange={(e) => updateInput(i, 'type', e.target.value)}
                        placeholder="Type" className="rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ width: 90, background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      />
                      <button onClick={() => removeInput(i)} className="text-red-500 hover:text-red-400 text-xs px-1">✕</button>
                    </div>
                  ))}
                </div>

                {/* Outputs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] text-gray-400 uppercase tracking-wider">Outputs</label>
                    <button onClick={addOutput} className="text-xs text-blue-400 hover:text-blue-300">+ Add</button>
                  </div>
                  {outputs.map((out, i) => (
                    <div key={i} className="flex gap-2 mb-1.5">
                      <input
                        value={out.name} onChange={(e) => updateOutput(i, 'name', e.target.value)}
                        placeholder="name" className="flex-1 rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      />
                      <input
                        value={out.type} onChange={(e) => updateOutput(i, 'type', e.target.value)}
                        placeholder="Type" className="rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ width: 90, background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      />
                      <button onClick={() => removeOutput(i)} className="text-red-500 hover:text-red-400 text-xs px-1">✕</button>
                    </div>
                  ))}
                </div>

                {/* Properties */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] text-gray-400 uppercase tracking-wider">Properties</label>
                    <button onClick={addProperty} className="text-xs text-blue-400 hover:text-blue-300">+ Add</button>
                  </div>
                  {properties.map((prop, i) => (
                    <div key={i} className="flex gap-2 mb-1.5 items-center">
                      <input
                        value={prop.name} onChange={(e) => updateProperty(i, 'name', e.target.value)}
                        placeholder="name" className="flex-1 rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      />
                      <select
                        value={prop.type} onChange={(e) => updateProperty(i, 'type', e.target.value)}
                        className="rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ width: 80, background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      >
                        <option value="text">text</option>
                        <option value="number">number</option>
                        <option value="toggle">toggle</option>
                        <option value="combo">combo</option>
                      </select>
                      <input
                        value={String(prop.default)} onChange={(e) => updateProperty(i, 'default', e.target.value)}
                        placeholder="default" className="rounded px-2 py-1 text-xs text-white outline-none"
                        style={{ width: 80, background: '#2a2a2e', border: '1px solid #3a3a40' }}
                      />
                      <button onClick={() => removeProperty(i)} className="text-red-500 hover:text-red-400 text-xs px-1">✕</button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Code editor tab */
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] text-gray-400 uppercase tracking-wider">Python Implementation</span>
                  <button
                    onClick={() => setCode(boilerplate)}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Reset to boilerplate
                  </button>
                </div>
                <PythonCodeEditor
                  value={code || boilerplate}
                  onChange={setCode}
                />
              </div>
            )}
          </div>

          {/* Right: Live Preview */}
          <div className="flex flex-col items-center justify-center p-5" style={{ width: 280 }}>
            <NodePreview
              name={name} category={category}
              inputs={inputs} outputs={outputs} properties={properties}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3" style={{ borderTop: '1px solid #3a3a40' }}>
          <div className="text-xs" style={{ maxWidth: '60%' }}>
            {validationErrors.length > 0 ? (
              <ul className="m-0 p-0 list-none">
                {validationErrors.map((err, i) => (
                  <li key={i} className="text-orange-400">
                    {err.message}
                  </li>
                ))}
              </ul>
            ) : error ? (
              <span className="text-red-400">{error}</span>
            ) : null}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-xs rounded"
              style={{ background: '#3a3a40', color: '#aaa' }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              className="px-4 py-1.5 text-xs font-medium rounded"
              style={{
                background: saving || !name.trim() ? '#3a3a40' : '#4a9eff',
                color: saving || !name.trim() ? '#666' : '#fff',
                cursor: saving || !name.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Saving...' : 'Save Node'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

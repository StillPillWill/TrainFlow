import React, { useMemo, useCallback } from 'react';

interface PropertyPanelProps {
  node: any | null;
  onClose: () => void;
}

const PropertyPanel: React.FC<PropertyPanelProps> = ({ node, onClose }) => {
  const handlePropertyChange = useCallback(
    (name: string, value: any) => {
      if (!node) return;
      try {
        node.setProperty(name, value);
        if (node.graph) {
          node.graph.setDirty(true, true);
        }
      } catch (err) {
        console.error('[PropertyPanel] Error setting property:', err);
      }
    },
    [node]
  );

  const properties = useMemo(() => {
    if (!node) return [];
    const props: { name: string; type: string; value: any; options?: any }[] = [];

    if (node.properties) {
      Object.keys(node.properties).forEach((key) => {
        const val = node.properties[key];
        const widget = node.widgets?.find((w: any) => w.name === key);
        props.push({
          name: key,
          type: widget?.type || typeof val,
          value: val,
          options: widget?.options,
        });
      });
    }

    if (node.widgets) {
      const existingNames = new Set(props.map((p) => p.name));
      node.widgets.forEach((w: any) => {
        if (!existingNames.has(w.name)) {
          props.push({
            name: w.name,
            type: w.type,
            value: w.value,
            options: w.options,
          });
        }
      });
    }

    return props;
  }, [node]);

  if (!node) {
    return null;
  }

  const renderField = (prop: { name: string; type: string; value: any; options?: any }) => {
    const fieldId = `prop-${prop.name}`;

    switch (prop.type) {
      case 'text':
      case 'string':
        return (
          <div key={prop.name} className="tf-pp-field">
            <label htmlFor={fieldId} className="tf-pp-label">{prop.name}</label>
            <input
              id={fieldId}
              type="text"
              className="tf-pp-input"
              value={prop.value ?? ''}
              onChange={(e) => handlePropertyChange(prop.name, e.target.value)}
            />
          </div>
        );

      case 'number':
      case 'int':
      case 'float':
        return (
          <div key={prop.name} className="tf-pp-field">
            <label htmlFor={fieldId} className="tf-pp-label">{prop.name}</label>
            <input
              id={fieldId}
              type="number"
              className="tf-pp-input"
              value={prop.value ?? 0}
              min={prop.options?.min}
              max={prop.options?.max}
              step={prop.options?.step ?? 1}
              onChange={(e) => handlePropertyChange(prop.name, Number(e.target.value))}
            />
          </div>
        );

      case 'combo':
      case 'dropdown':
      case 'enum':
        const options: string[] = prop.options?.values || prop.options || [];
        return (
          <div key={prop.name} className="tf-pp-field">
            <label htmlFor={fieldId} className="tf-pp-label">{prop.name}</label>
            <select
              id={fieldId}
              className="tf-pp-select"
              value={prop.value ?? ''}
              onChange={(e) => handlePropertyChange(prop.name, e.target.value)}
            >
              {options.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        );

      case 'toggle':
      case 'boolean':
        return (
          <div key={prop.name} className="tf-pp-field tf-pp-toggle-row">
            <label htmlFor={fieldId} className="tf-pp-label">{prop.name}</label>
            <button
              id={fieldId}
              type="button"
              className={`tf-pp-toggle ${prop.value ? 'tf-pp-toggle--on' : ''}`}
              onClick={() => handlePropertyChange(prop.name, !prop.value)}
              role="switch"
              aria-checked={!!prop.value}
            >
              <span className="tf-pp-toggle-knob" />
            </button>
          </div>
        );

      case 'button':
        return (
          <div key={prop.name} className="tf-pp-field">
            <button
              type="button"
              className="tf-pp-btn-action"
              onClick={() => {
                if (typeof prop.options?.callback === 'function') {
                  prop.options.callback();
                }
              }}
            >
              {prop.name}
            </button>
          </div>
        );

      default:
        return (
          <div key={prop.name} className="tf-pp-field">
            <label htmlFor={fieldId} className="tf-pp-label">{prop.name}</label>
            <input
              id={fieldId}
              type="text"
              className="tf-pp-input"
              value={String(prop.value ?? '')}
              onChange={(e) => handlePropertyChange(prop.name, e.target.value)}
            />
          </div>
        );
    }
  };

  return (
    <div className={`tf-pp-panel ${node ? 'tf-pp-panel--open' : ''}`}>
      <div className="tf-pp-header">
        <div className="tf-pp-header-info">
          <span className="tf-pp-title">{node.type || 'Node'}</span>
          <span className="tf-pp-node-id">#{node.id}</span>
        </div>
        <button
          type="button"
          className="tf-pp-close"
          onClick={onClose}
          aria-label="Close panel"
        >
          ✕
        </button>
      </div>

      <div className="tf-pp-body">
        {properties.length === 0 ? (
          <div className="tf-pp-empty">No editable properties</div>
        ) : (
          properties.map(renderField)
        )}
      </div>

      <div className="tf-pp-footer">
        <div className="flex items-center gap-2 text-xs" style={{ color: '#888' }}>
          <span>Type: {node.type}</span>
          <span>ID: #{node.id}</span>
        </div>
      </div>
    </div>
  );
};

export default PropertyPanel;

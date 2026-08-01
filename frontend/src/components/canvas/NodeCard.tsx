/**
 * NodeCard Component
 *
 * Renders a node card for the canvas, displaying inputs and outputs
 * with their corresponding widget components. Each input/output slot
 * is mapped to a widget type via WIDGET_REGISTRY, and the appropriate
 * widget component is rendered with the correct visual style config.
 *
 * Inputs with editable types (STRING, NUMBER, BOOLEAN, COMBO, FILE)
 * are interactive. TENSOR outputs are read-only.
 */

import React, { useMemo } from 'react';
import { WIDGET_REGISTRY, WidgetType, getWidgetConfig } from './widgetRegistry';
import { StringWidget } from './widgets/StringWidget';
import { NumberWidget } from './widgets/NumberWidget';
import { BooleanWidget } from './widgets/BooleanWidget';
import { ComboWidget } from './widgets/ComboWidget';
import { FileWidget } from './widgets/FileWidget';
import { TensorWidget } from './widgets/TensorWidget';
import type { TensorInfo } from './widgets/TensorWidget';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Input slot definition for a node. */
export interface NodeInputSlot {
  /** Display name of the input (e.g. "model", "text"). */
  name: string;
  /** Widget type identifier (e.g. "STRING", "NUMBER", "TENSOR"). */
  type: string;
  /** Current value of the input. */
  value?: unknown;
  /** Additional options for combo widgets (list of choices). */
  options?: Array<string | { label: string; value: string }>;
  /** Min/max/step for number widgets. */
  min?: number;
  max?: number;
  step?: number;
}

/** Output slot definition for a node. */
export interface NodeOutputSlot {
  /** Display name of the output (e.g. "dataset", "model"). */
  name: string;
  /** Widget type identifier (e.g. "TENSOR", "STRING"). */
  type: string;
  /** Current value of the output. */
  value?: unknown;
  /** Tensor info for TENSOR-type outputs. */
  tensorInfo?: TensorInfo | null;
}

/** Props for the NodeCard component. */
export interface NodeCardProps {
  /** Unique node identifier. */
  nodeId: string | string;
  /** Node display title. */
  title: string;
  /** Category color for the header. */
  color?: string;
  /** Input slots to render. */
  inputs?: NodeInputSlot[];
  /** Output slots to render. */
  outputs?: NodeOutputSlot[];
  /** Callback when an input value changes. */
  onInputChange?: (nodeId: string, inputName: string, value: unknown) => void;
  /** Whether the node is currently executing. */
  isExecuting?: boolean;
  /** Whether the node is selected. */
  isSelected?: boolean;
}

// ---------------------------------------------------------------------------
// Widget Renderer
// ---------------------------------------------------------------------------

/**
 * Renders the appropriate widget for a given input slot.
 * Maps the slot's type to a widget component using the registry.
 */
function renderInputWidget(
  slot: NodeInputSlot,
  value: unknown,
  onChange: (val: unknown) => void,
  disabled: boolean,
): React.ReactNode {
  const config = getWidgetConfig(slot.type);

  switch (slot.type) {
    case WidgetType.STRING:
      return (
        <StringWidget
          value={String(value ?? config.defaultValue)}
          onChange={(v) => onChange(v)}
          styleConfig={config}
          disabled={disabled}
          placeholder={`Enter ${config.label.toLowerCase()}...`}
        />
      );

    case WidgetType.NUMBER:
      return (
        <NumberWidget
          value={typeof value === 'number' ? value : Number(config.defaultValue)}
          onChange={(v) => onChange(v)}
          styleConfig={config}
          min={slot.min}
          max={slot.max}
          step={slot.step}
          disabled={disabled}
        />
      );

    case WidgetType.BOOLEAN:
      return (
        <BooleanWidget
          value={typeof value === 'boolean' ? value : Boolean(config.defaultValue)}
          onChange={(v) => onChange(v)}
          styleConfig={config}
          disabled={disabled}
        />
      );

    case WidgetType.COMBO:
      return (
        <ComboWidget
          value={String(value ?? config.defaultValue)}
          onChange={(v) => onChange(v)}
          styleConfig={config}
          options={slot.options ?? []}
          disabled={disabled}
        />
      );

    case WidgetType.FILE:
      return (
        <FileWidget
          value={String(value ?? config.defaultValue)}
          onChange={(v) => onChange(v)}
          styleConfig={config}
          disabled={disabled}
        />
      );

    default:
      // Fallback to text input for unknown types
      return (
        <StringWidget
          value={String(value ?? '')}
          onChange={(v) => onChange(v)}
          styleConfig={getWidgetConfig(WidgetType.STRING)}
          disabled={disabled}
          placeholder={slot.type}
        />
      );
  }
}

/**
 * Renders the appropriate widget for a given output slot.
 * TENSOR outputs show a read-only TensorWidget; others show a read-only badge.
 */
function renderOutputWidget(
  slot: NodeOutputSlot,
  value: unknown,
): React.ReactNode {
  const config = getWidgetConfig(slot.type);

  // Tensor outputs get the full TensorWidget (read-only)
  if (slot.type === WidgetType.TENSOR) {
    return (
      <TensorWidget
        value={slot.tensorInfo ?? (value as TensorInfo) ?? null}
        styleConfig={config}
        disabled={true}
      />
    );
  }

  // Other outputs show a compact read-only display
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: config.colors.fg,
          backgroundColor: config.colors.bg,
          padding: '2px 8px',
          borderRadius: 4,
          alignSelf: 'flex-start',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
        }}
      >
        {config.label}
      </label>
      <div
        style={{
          padding: '6px 10px',
          fontSize: 12,
          fontFamily: 'monospace',
          color: config.colors.bg,
          backgroundColor: config.colors.bgTint,
          border: `1.5px solid ${config.colors.border}`,
          borderRadius: 6,
          minHeight: 28,
          display: 'flex',
          alignItems: 'center',
          opacity: 0.8,
        }}
      >
        {value != null ? String(value) : (
          <span style={{ fontStyle: 'italic', color: '#94A3B8' }}>
            No data
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// NodeCard Component
// ---------------------------------------------------------------------------

/**
 * NodeCard renders a visual node card with inputs and outputs,
 * each using the appropriate widget component from the registry.
 *
 * Layout:
 * - Header bar with title and category color
 * - Input section (interactive widgets)
 * - Output section (read-only widgets)
 * - Consistent spacing between slots
 */
export const NodeCard: React.FC<NodeCardProps> = ({
  nodeId,
  title,
  color = '#868e96',
  inputs = [],
  outputs = [],
  onInputChange,
  isExecuting = false,
  isSelected = false,
}) => {
  const handleInputChange = useMemo(
    () => (inputName: string, value: unknown) => {
      if (onInputChange) {
        onInputChange(nodeId, inputName, value);
      }
    },
    [nodeId, onInputChange],
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: 220,
        backgroundColor: '#1e1e2e',
        borderRadius: 8,
        border: `1.5px solid ${isSelected ? '#74b9ff' : '#313244'}`,
        boxShadow: isExecuting
          ? `0 0 12px ${color}88`
          : '0 2px 8px rgba(0,0,0,0.3)',
        overflow: 'hidden',
        transition: 'border-color 0.15s, box-shadow 0.15s',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          backgroundColor: color,
          color: '#ffffff',
          fontSize: 13,
          fontWeight: 700,
          fontFamily: 'monospace',
          letterSpacing: 0.3,
        }}
      >
        <span style={{ opacity: 0.7, fontSize: 10 }}>#{nodeId}</span>
        <span>{title}</span>
      </div>

      {/* Body */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: '10px 12px',
        }}
      >
        {/* Inputs Section */}
        {inputs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {inputs.map((slot) => (
              <div key={slot.name}>
                {renderInputWidget(
                  slot,
                  slot.value,
                  (val) => handleInputChange(slot.name, val),
                  isExecuting,
                )}
              </div>
            ))}
          </div>
        )}

        {/* Separator when both inputs and outputs exist */}
        {inputs.length > 0 && outputs.length > 0 && (
          <div
            style={{
              height: 1,
              backgroundColor: '#313244',
              margin: '2px 0',
            }}
          />
        )}

        {/* Outputs Section */}
        {outputs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {outputs.map((slot) => (
              <div key={slot.name}>
                {renderOutputWidget(slot, slot.value)}
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {inputs.length === 0 && outputs.length === 0 && (
          <div
            style={{
              fontSize: 11,
              color: '#6c7086',
              fontStyle: 'italic',
              textAlign: 'center',
              padding: '8px 0',
            }}
          >
            No inputs or outputs
          </div>
        )}
      </div>
    </div>
  );
};

export default NodeCard;

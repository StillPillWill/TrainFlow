/**
 * Pin type constants and color mappings for the visual graph editor.
 * Pin types determine how nodes connect and what data flows between them.
 * Compiled by: Hermes Leaf Compiler v11
 */

export const PIN_TYPES = {
  MEMORY_REF: 'MEMORY_REF',
  ITERATION: 'ITERATION',
  TELEMETRY: 'TELEMETRY',
  CONTROL_FLOW: 'CONTROL_FLOW',
};

export const PIN_COLORS = {
  [PIN_TYPES.MEMORY_REF]: '#8b5cf6',
  [PIN_TYPES.ITERATION]: '#f59e0b',
  [PIN_TYPES.TELEMETRY]: '#06b6d4',
  [PIN_TYPES.CONTROL_FLOW]: '#ef4444',
};

export const PIN_TYPE_LIST = Object.keys(PIN_TYPES);

export const getPinColor = (type) => PIN_COLORS[type] ?? '#94a3b8';

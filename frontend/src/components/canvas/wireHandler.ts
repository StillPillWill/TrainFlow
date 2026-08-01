// wireHandler.ts — Wire/Connection Rendering & Validation
// Canvas: LiteGraph canvas for TrainFlow node editor
// Compiled by: Hermes Leaf Compiler v12

import type { LLink } from 'litegraph.js';

// --- Type Compatibility Matrix ---
const TYPE_COMPATIBILITY: Record<string, string[]> = {
  MODEL: ['MODEL', 'ANY'],
  DATA: ['DATA', 'ANY'],
  TENSOR: ['TENSOR', 'ANY'],
  NUMBER: ['NUMBER', 'ANY'],
  STRING: ['STRING', 'ANY'],
  ANY: ['MODEL', 'DATA', 'TENSOR', 'NUMBER', 'STRING', 'ANY'],
};

// --- Type-Based Wire Colors (ComfyUI style) ---
export const TYPE_COLORS: Record<string, string> = {
  MODEL: '#4a9eff',      // blue
  DATASET: '#2a9664',    // green
  DATALOADER: '#2a9664', // green
  TENSOR: '#ffd43b',     // yellow
  OPTIMIZER: '#642a96',  // purple
  LOSS: '#ff6b6b',       // red
  METRICS: '#ffd43b',    // yellow
  CONFIG: '#aaaaaa',     // gray
  TOKENIZER: '#962a64',  // pink
  STRING: '#aaaaaa',     // gray
  NUMBER: '#aaaaaa',     // gray
  ANY: '#888888',        // default gray
};

// --- Visual Constants ---
const WIRE_DEFAULT_COLOR = '#888888';
const WIRE_SELECTED_COLOR = '#4a9eff';
const WIRE_DEFAULT_WIDTH = 2;
const WIRE_HOVER_WIDTH = 3;
const BEZIER_OFFSET = 50;
const VALID_TARGET_GLOW = '#51cf66';
const INVALID_TARGET_TINT = 'rgba(255,107,107,0.3)';

// --- Public API ---

/**
 * Validates whether an output port type can connect to an input port type.
 * Used by LiteGraph's onConnect callback to gate new wires.
 */
export function validateConnection(outputType: string, inputType: string): boolean {
  const allowed = TYPE_COMPATIBILITY[outputType];
  if (!allowed) return false;
  return allowed.includes(inputType);
}

/**
 * Returns the wire color for a given link based on type and selection state.
 * If nodeType is provided, returns the type-based color; otherwise falls back to default gray.
 * Selected wires always return bright blue.
 */
export function getWireColorByType(type: string): string {
  return TYPE_COLORS[type] || TYPE_COLORS.ANY;
}

/**
 * Returns the wire color for a given link based on selection state and type.
 */
export function getWireColor(
  link: LLink,
  selectedLinkId: number | null,
  nodeType?: string,
): string {
  if (link && selectedLinkId !== null && link.id === selectedLinkId) {
    return WIRE_SELECTED_COLOR;
  }
  if (nodeType) {
    return getWireColorByType(nodeType);
  }
  return WIRE_DEFAULT_COLOR;
}

/**
 * Returns wire stroke width based on hover state.
 */
export function getWireWidth(isHovered: boolean): number {
  return isHovered ? WIRE_HOVER_WIDTH : WIRE_DEFAULT_WIDTH;
}

/**
 * Computes bezier control points for a wire between two slots.
 * Returns [cp1x, cp1y, cp2x, cp2y] for canvas bezierCurveTo.
 */
export function computeBezierControlPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): [number, number, number, number] {
  const dx = Math.abs(x2 - x1);
  const offset = Math.max(BEZIER_OFFSET, dx * 0.4);
  return [x1 + offset, y1, x2 - offset, y2];
}

/**
 * Draws a single wire (bezier curve) on the given 2D canvas context.
 */
export function drawWire(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
): void {
  const [cp1x, cp1y, cp2x, cp2y] = computeBezierControlPoints(x1, y1, x2, y2);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/**
 * Draws visual feedback on all input slots while dragging a wire.
 * Valid slots glow green; invalid slots get a red tint.
 */
export function drawSlotFeedback(
  ctx: CanvasRenderingContext2D,
  slots: Array<{ x: number; y: number; type: string }>,
  dragType: string,
): void {
  for (const slot of slots) {
    const isValid = validateConnection(dragType, slot.type);
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = isValid ? VALID_TARGET_GLOW : INVALID_TARGET_TINT;
    ctx.fill();
  }
}

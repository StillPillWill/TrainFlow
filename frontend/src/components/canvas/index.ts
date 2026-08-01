// src/components/canvas/index.ts — Barrel export for canvas module
export { default as GraphCanvas } from './LiteGraphCanvas';
export { registerAllNodes, registerFromSchema, registerCustomNode } from './nodeRegistry';
export { validateConnection, drawWire, drawSlotFeedback } from './wireHandler';
export { restoreWidgetValues, extractWidgetValues, initializeNodeProperties } from './nodeDataBridge';

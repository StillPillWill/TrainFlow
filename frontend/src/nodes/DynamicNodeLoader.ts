// DynamicNodeLoader — Fetches backend-registered nodes and registers them in LiteGraph's palette
// File: src/nodes/DynamicNodeLoader.ts
// Compiled by: Hermes Leaf Compiler v12

import { LiteGraph, LGraphNode, widgetTypes } from 'litegraph.js';

// Import static node classes for registration
import DataLoaderNode from './DataLoaderNode';
import PyTorchModuleNode from './PyTorchModuleNode';
import OptimizerNode from './OptimizerNode';
import LossFunctionNode from './LossFunctionNode';
import TrainingLoopNode from './TrainingLoopNode';

// ─── Static Node Registry ──────────────────────────────────────────────────

/** Names of all statically-defined node types (excluded from dynamic loading). */
const STATIC_NODE_NAMES: readonly string[] = [
  'DataLoaderNode',
  'PyTorchModuleNode',
  'OptimizerNode',
  'LossFunctionNode',
  'TrainingLoopNode',
];

/**
 * Register all built-in TrainFlow node types with LiteGraph.
 * Must be called once on app startup before canvas initialization.
 */
export function registerStaticNodes(): void {
  LiteGraph.registerNodeType('Data Prep/Loaders', DataLoaderNode);
  LiteGraph.registerNodeType('Architectures', PyTorchModuleNode);
  LiteGraph.registerNodeType('Training/Optimizers', OptimizerNode);
  LiteGraph.registerNodeType('Training/Loss', LossFunctionNode);
  LiteGraph.registerNodeType('Training/Loops', TrainingLoopNode);

  console.log('[TrainFlow] Registered 5 static node types');
}

// ─── Dynamic Node Loader ───────────────────────────────────────────────────

/**
 * Backend node definition shape from GET /api/nodes.
 */
interface BackendNodeDef {
  category?: string;
  inputs?: Record<string, string>;
  outputs?: Record<string, string>;
  widgets?: Array<{
    name: string;
    type: string;
    default?: unknown;
    options?: string[];
  }>;
  title?: string;
  description?: string;
  name?: string;
}

interface BackendNodesResponse {
  nodes: Record<string, BackendNodeDef>;
}

/**
 * Create a dynamic LiteGraph node class from a backend node definition.
 */
function createDynamicNodeClass(nodeName: string, nodeDef: BackendNodeDef) {
  class DynamicNode extends LGraphNode {
    constructor() {
      super();
      this.title = nodeDef.title || nodeName;

      // Register input slots
      if (nodeDef.inputs) {
        for (const [inputName, inputType] of Object.entries(nodeDef.inputs)) {
          this.addInput(inputName, inputType);
        }
      }

      // Register output slots
      if (nodeDef.outputs) {
        for (const [outputName, outputType] of Object.entries(nodeDef.outputs)) {
          this.addOutput(outputName, outputType);
        }
      }

      // Register widgets
      if (nodeDef.widgets) {
        for (const widget of nodeDef.widgets) {
          const widgetType =
            (widget.type || 'text') as widgetTypes;
          const widgetOpts =
            widget.options ? { values: widget.options } : undefined;
          this.addWidget(
            widgetType,
            widget.name,
            widget.default,
            () => {},
            widgetOpts
          );
        }
      }
    }
  }

  // Static metadata
  (DynamicNode as any).title = nodeDef.title || nodeName;
  (DynamicNode as any).desc = nodeDef.description || 'Dynamically loaded node';

  return DynamicNode;
}

/**
 * Fetch dynamic nodes from the TrainFlow backend and register any that
 * are NOT part of the static set. Fails gracefully on network errors.
 */
export async function loadDynamicNodes(): Promise<void> {
  try {
    const response = await fetch('http://localhost:8420/api/nodes');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data: BackendNodesResponse = await response.json();
    let count = 0;

    for (const [nodeName, nodeDef] of Object.entries(data.nodes)) {
      // Skip nodes that are already registered statically
      if (STATIC_NODE_NAMES.includes(nodeName)) {
        continue;
      }

      const DynamicNodeClass = createDynamicNodeClass(nodeName, nodeDef);
      const category = nodeDef.category || 'Dynamic';
      LiteGraph.registerNodeType(`${category}/${nodeName}`, DynamicNodeClass);
      count++;
    }

    if (count > 0) {
      console.log(`[TrainFlow] Registered ${count} dynamic nodes`);
    }
  } catch (error) {
    console.warn('[TrainFlow] Could not fetch dynamic nodes:', error);
  }
}

// ─── Initialization Entry Point ─────────────────────────────────────────────

/**
 * Convenience function: registers all static nodes then loads dynamic nodes.
 * Call once on app startup.
 */
export async function initNodes(): Promise<void> {
  registerStaticNodes();
  await loadDynamicNodes();
}

/**
 * nodeRegistry.ts - Registers TrainFlow node types with LiteGraph.
 * All nodes come from the backend /api/nodes endpoint — no built-in nodes.
 */

import LG from 'litegraph.js/build/litegraph.js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LiteGraph: any = (LG as any).LiteGraph ?? LG;

/* -- Types ----------------------------------------------------------- */

interface NodeInput { name: string; type: string; }
interface NodeOutput { name: string; type: string; }
interface NodeProperty {
  name: string;
  type: "combo" | "number" | "text" | "toggle";
  default: string | number | boolean;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
}

export interface NodeSchema {
  name: string;
  category: string;
  inputs: NodeInput[];
  outputs: NodeOutput[];
  properties: NodeProperty[];
}

/* -- Category colors ------------------------------------------------- */

const CATEGORY_COLORS: Record<string, string> = {
  "Data": "var(--node-data)",
  "Model": "var(--node-model)",
  "Training": "var(--node-training)",
  "Evaluation": "var(--node-eval)",
  "Utility": "var(--node-utility)",
  "Variables": "var(--node-custom)",
  "Custom": "var(--node-custom)",
  "Data/Loaders": "var(--node-data)",
  "Architectures": "var(--node-model)",
  "Training/Optimizers": "var(--node-training)",
  "Training/Loss": "var(--node-training)",
  "Training/Loops": "var(--node-training)",
};

/* -- No built-in nodes ------------------------------------------------ */
// All nodes come from the backend /api/nodes endpoint
export const STATIC_NODES: Array<{
  type: string;
  title: string;
  category: string;
  inputs: NodeInput[];
  outputs: NodeOutput[];
  properties: NodeProperty[];
}> = [];

/* -- Registration helpers -------------------------------------------- */

function buildNodeCtor(nodeDef: {
  inputs: NodeInput[];
  outputs: NodeOutput[];
  properties: NodeProperty[];
}): any {
  const catColor = CATEGORY_COLORS[nodeDef.properties?.[0]?.name] ?? "#868e96";
  const ctor = function (this: any) {
    for (const inp of nodeDef.inputs) this.addInput(inp.name, inp.type);
    for (const out of nodeDef.outputs) this.addOutput(out.name, out.type);

    if (!this.properties) this.properties = {};
    for (const prop of nodeDef.properties) {
      if (this.properties[prop.name] === undefined) {
        this.properties[prop.name] = prop.default;
      }
    }

    for (const prop of nodeDef.properties) {
      const cb = (v: string | number | boolean) => {
        this.properties[prop.name] = v;
        if (this.graph) this.graph.setDirty(true, true);
      };
      if (prop.type === "combo") this.addWidget("combo", prop.name, this.properties[prop.name] ?? prop.default, cb, { values: prop.options });
      else if (prop.type === "number") this.addWidget("number", prop.name, this.properties[prop.name] ?? prop.default, cb, { min: prop.min, max: prop.max, step: prop.step });
      else if (prop.type === "text") this.addWidget("text", prop.name, this.properties[prop.name] ?? prop.default, cb);
      else if (prop.type === "toggle") this.addWidget("toggle", prop.name, this.properties[prop.name] ?? prop.default, cb);
    }
    this.color = catColor;
  };
  ctor.title = nodeDef.properties?.[0]?.name ?? "Node";
  return ctor;
}

/* -- Public API ------------------------------------------------------ */

/**
 * Register all built-in TrainFlow node types with LiteGraph.
 * Currently empty — all nodes come from the backend.
 */
export function registerAllNodes(): void {
  // No built-in nodes — register compound node for encapsulation
  function CompoundNode(this: any) {
    this.addInput("execute", "EXEC");
    this.addProperty("group_name", "Group");
    this.addProperty("encapsulated_data", null);
    this.color = "#3a3a4a";
    this.bgcolor = "#2a2a3a";
    this.shape = "box";
  }
  CompoundNode.title = "Group";
  (LiteGraph as any).registerNodeType("compound/group", CompoundNode);
}

/**
 * Register a single custom node (from NodeCreatorModal) with LiteGraph.
 * Color: #b197fc (purple) for all custom nodes.
 */
export function registerCustomNode(def: {
  name: string;
  inputs: { name: string; type: string }[];
  outputs: { name: string; type: string }[];
  properties: { name: string; type: 'combo' | 'number' | 'text' | 'toggle'; default: string | number | boolean; options?: string[] }[];
}): void {
  const type = `Custom/${def.name}`;
  if ((LiteGraph as any).registered_node_types[type]) return;
  const ctor = function (this: any) {
    for (const inp of def.inputs) this.addInput(inp.name, inp.type);
    for (const out of def.outputs) this.addOutput(out.name, out.type);

    if (!this.properties) this.properties = {};
    for (const prop of def.properties) {
      if (this.properties[prop.name] === undefined) {
        this.properties[prop.name] = prop.default;
      }
    }

    for (const prop of def.properties) {
      const cb = (v: string | number | boolean) => {
        this.properties[prop.name] = v;
        if (this.graph) this.graph.setDirty(true, true);
      };
      if (prop.type === "combo") this.addWidget("combo", prop.name, this.properties[prop.name] ?? prop.default, cb, { values: prop.options });
      else if (prop.type === "number") this.addWidget("number", prop.name, this.properties[prop.name] ?? prop.default, cb);
      else if (prop.type === "text") this.addWidget("text", prop.name, this.properties[prop.name] ?? prop.default, cb);
      else if (prop.type === "toggle") this.addWidget("toggle", prop.name, this.properties[prop.name] ?? prop.default, cb);
    }
    this.color = "#b197fc";
  };
  ctor.title = def.name;
  (LiteGraph as any).registerNodeType(type, ctor);
}

/**
 * Dynamically register node types from a backend schema response.
 */
export function registerFromSchema(nodes: NodeSchema[]): void {
  for (const node of nodes) {
    const ctor = function (this: any) {
      for (const inp of node.inputs) this.addInput(inp.name, inp.type);
      for (const out of node.outputs) this.addOutput(out.name, out.type);

      if (!this.properties) this.properties = {};
      for (const prop of node.properties) {
        if (this.properties[prop.name] === undefined) {
          this.properties[prop.name] = prop.default;
        }
      }

      for (const prop of node.properties) {
        const cb = (v: string | number | boolean) => {
          this.properties[prop.name] = v;
          if (this.graph) this.graph.setDirty(true, true);
        };
        if (prop.type === "combo") this.addWidget("combo", prop.name, this.properties[prop.name] ?? prop.default, cb, { values: prop.options });
        else if (prop.type === "number") this.addWidget("number", prop.name, this.properties[prop.name] ?? prop.default, cb, { min: prop.min, max: prop.max, step: prop.step });
        else if (prop.type === "text") this.addWidget("text", prop.name, this.properties[prop.name] ?? prop.default, cb);
        else if (prop.type === "toggle") this.addWidget("toggle", prop.name, this.properties[prop.name] ?? prop.default, cb);
      }
      this.color = CATEGORY_COLORS[node.category] ?? "#868e96";
    };
    ctor.title = node.name;
    (LiteGraph as any).registerNodeType(node.category + "/" + node.name, ctor);
  }
}
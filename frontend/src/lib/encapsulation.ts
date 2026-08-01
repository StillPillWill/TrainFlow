/* ═══════════════════════════════════════════════════════════════════════════
   encapsulation.ts — Turn selected nodes into a single compound node
   
   ALGORITHM:
   1. User selects nodes → right-click → "Encapsulate"
   2. Analyze connections to determine input/output ports
   3. Create a Compound node that:
      - Has input ports matching external→internal connections  
      - Has output ports matching internal→external connections
      - Stores the inner nodes + links as serialized data
      - Executes the inner graph at runtime
   4. "Decapsulate" reverses the process
   
   Port naming: Uses the first external connection's name/type.
   If multiple external connections hit the same node, each becomes a port.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface EncapsulatedData {
  id: string;
  name: string;
  innerNodes: any[];  // serialized node data
  innerLinks: any[];  // serialized link data  
  inputPorts: PortDef[];
  outputPorts: PortDef[];
}

export interface PortDef {
  name: string;
  type: string;
  /** The inner node ID this port connects to */
  targetNodeId: number;
  /** The slot index on the target node */
  targetSlot: number;
}

/**
 * Analyze a group of nodes and compute encapsulation topology.
 * Returns null if group is empty or has no external connections.
 */
export function analyzeGroup(
  nodes: any[],
  allLinks: Map<number, any> | any[],
): EncapsulatedData | null {
  if (nodes.length === 0) return null;

  const nodeIds = new Set(nodes.map(n => n.id));
  const inputPorts: PortDef[] = [];
  const outputPorts: PortDef[] = [];
  const innerLinks: any[] = [];

  // Iterate all links
  const links = Array.isArray(allLinks) ? allLinks : Array.from(allLinks.values());
  
  for (const link of links) {
    const src = typeof link[0] === 'number' ? link[0] : link.origin_id;
    const srcSlot = typeof link[1] === 'number' ? link[1] : link.origin_slot;
    const tgt = typeof link[2] === 'number' ? link[2] : link.target_id;
    const tgtSlot = typeof link[3] === 'number' ? link[3] : link.target_slot;

    const srcIn = nodeIds.has(src);
    const tgtIn = nodeIds.has(tgt);

    if (!srcIn && tgtIn) {
      // External → Internal = INPUT port
      const tgtNode = nodes.find(n => n.id === tgt);
      const inputName = tgtNode?.inputs?.[tgtSlot]?.name || `input_${inputPorts.length}`;
      const inputType = tgtNode?.inputs?.[tgtSlot]?.type || 'ANY';
      inputPorts.push({ name: inputName, type: inputType, targetNodeId: tgt, targetSlot: tgtSlot });
    } else if (srcIn && !tgtIn) {
      // Internal → External = OUTPUT port
      const srcNode = nodes.find(n => n.id === src);
      const outputName = srcNode?.outputs?.[srcSlot]?.name || `output_${outputPorts.length}`;
      const outputType = srcNode?.outputs?.[srcSlot]?.type || 'ANY';
      outputPorts.push({ name: outputName, type: outputType, targetNodeId: src, targetSlot: srcSlot });
    } else if (srcIn && tgtIn) {
      // Internal → Internal = inner link
      innerLinks.push([src, srcSlot, tgt, tgtSlot]);
    }
  }

  if (inputPorts.length === 0 && outputPorts.length === 0) return null;

  return {
    id: `compound_${Date.now()}`,
    name: `Group (${nodes.length} nodes)`,
    innerNodes: nodes.map(n => n.serialize ? n.serialize() : n),
    innerLinks,
    inputPorts,
    outputPorts,
  };
}

/**
 * Register the compound node type with LiteGraph.
 * Call once during canvas initialization.
 */
export function registerCompoundNode(LiteGraph: any) {
  function CompoundNode(this: any) {
    this.addInput('execute', 'EXEC');
    this.addProperty('group_name', 'Group');
    this.addProperty('encapsulated_data', null);
    this._isCompound = true;
    this._innerGraph = null;
    this._executing = false;
  }

  CompoundNode.title = 'Group';
  CompoundNode.color = '#3a3a4a';
  CompoundNode.bgcolor = '#2a2a3a';
  CompoundNode.shape = 'box';

  CompoundNode.prototype.onExecute = function () {
    // Execute inner graph if data is loaded
    if (this._innerGraph && !this._executing) {
      this._executing = true;
      try {
        // Inner graph execution happens via the kernel
      } finally {
        this._executing = false;
      }
    }
  };

  CompoundNode.prototype.onDblClick = function () {
    // Open inner graph in editor
    const data = this.properties.encapsulated_data;
    if (data) {
      console.log('[CompoundNode] Open inner graph:', data.name);
    }
  };

  CompoundNode.prototype.serialize = function () {
    const data = this.properties.encapsulated_data;
    return {
      id: this.id,
      type: 'compound/group',
      title: this.title,
      properties: {
        group_name: this.properties.group_name,
        encapsulated_data: data,
      },
      inputs: this.inputs?.map((i: any) => ({ name: i.name, type: i.type })) || [],
      outputs: this.outputs?.map((o: any) => ({ name: o.name, type: o.type })) || [],
    };
  };

  LiteGraph.registerNodeType('compound/group', CompoundNode);
}
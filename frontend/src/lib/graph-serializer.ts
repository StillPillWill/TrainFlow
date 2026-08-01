/**
 * graph-serializer.ts — Bidirectional serialization between LiteGraph.js
 * internal format and TrainFlow SPEC.md Section 7 workflow schema.
 *
 * Compiled by: Hermes Leaf Compiler v12
 */

// ─── Types ───────────────────────────────────────────────────────────────

export interface TrainflowWorkflow {
  trainflow_version: string;
  metadata: { title: string; author: string; created_at: string };
  nodes: TrainflowNode[];
  links: TrainflowLink[];
}

export interface TrainflowNode {
  id: string;
  type: string;
  position: [number, number];
  properties: Record<string, any>;
  /** Widget values — separate from properties for backward compatibility.
   *  During deserialization these are merged into properties so the execution
   *  pipeline always finds current widget values in node.properties. */
  widget_values?: Record<string, any>;
  outputs?: Array<{ name: string; type: string; links: number[]; slot_index: number }>;
  inputs?: Array<{ name: string; type: string; link: number | null; slot_index: number }>;
}

export interface TrainflowLink {
  id: string;
  source_node: string;
  source_slot: string;
  target_node: string;
  target_slot: string;
}

// ─── Serialization ───────────────────────────────────────────────────────

/**
 * Converts LiteGraph serialized data → TrainFlow workflow JSON.
 *
 * - Maps numeric node.id → "node_{id}" string
 * - Preserves node.pos as-is (array → array)
 * - Maps node.properties directly
 * - Resolves link slot indices → slot names using node.inputs / node.outputs
 * - Adds metadata with title, author='frontend', created_at
 */
export function serializeGraph(
  litegraphData: any,
  name?: string,
): TrainflowWorkflow {
  const nodes: TrainflowNode[] = (litegraphData.nodes ?? []).map((n: any) => {
    // Merge widget values into properties as a fallback — ensures values
    // captured by widget callbacks (which write to this.properties) are
    // always present even if a callback was missed.
    const mergedProps: Record<string, any> = { ...(n.properties ?? {}) };
    if (Array.isArray(n.widgets)) {
      for (const w of n.widgets) {
        if (w.name && w.value !== undefined && !(w.name in mergedProps)) {
          mergedProps[w.name] = w.value;
        }
      }
    }

    return {
      id: `node_${n.id}`,
      type: n.type,
      position: Array.isArray(n.pos) ? (n.pos as [number, number]) : [0, 0],
      properties: mergedProps,
    };
  });

  const links: TrainflowLink[] = (litegraphData.links ?? []).map(
    (link: any) => {
      // link = [link_id, source_node, source_slot_idx, target_node, target_slot_idx, type]
      const [linkId, srcNode, srcSlotIdx, tgtNode, tgtSlotIdx] = link;

      // Resolve slot indices to names
      const sourceNodeData = (litegraphData.nodes ?? []).find(
        (n: any) => n.id === srcNode,
      );
      const targetNodeData = (litegraphData.nodes ?? []).find(
        (n: any) => n.id === tgtNode,
      );

      const sourceSlotName =
        sourceNodeData?.outputs?.[srcSlotIdx]?.name ?? `slot_${srcSlotIdx}`;
      const targetSlotName =
        targetNodeData?.inputs?.[tgtSlotIdx]?.name ?? `slot_${tgtSlotIdx}`;

      return {
        id: `link_${linkId}`,
        source_node: `node_${srcNode}`,
        source_slot: sourceSlotName,
        target_node: `node_${tgtNode}`,
        target_slot: targetSlotName,
      };
    },
  );

  return {
    trainflow_version: '1.0.0',
    metadata: {
      title: name ?? 'Untitled Workflow',
      author: 'frontend',
      created_at: new Date().toISOString(),
    },
    nodes,
    links,
  };
}

// ─── Deserialization ─────────────────────────────────────────────────────

/**
 * Converts TrainFlow workflow JSON → LiteGraph compatible data.
 *
 * - Maps "node_N" ids back to numeric ids
 * - Restores pos, properties
 * - Rebuilds links array from named slots to slot indices
 */
export function deserializeGraph(workflow: TrainflowWorkflow): {
  nodes: any[];
  links: any[];
  /** Map of node string ID → property values (widget values merged in).
   *  Used by the canvas bridge to restore widget display after LiteGraph
   *  configure() restores properties. */
  nodeProperties: Record<string, Record<string, any>>;
} {
  // Build lookup maps: node_id_string → numeric_id, and
  // node_id_string → { inputs: [...], outputs: [...] } for slot index resolution
  const nodeIdMap: Record<string, number> = {};
  for (const node of workflow.nodes) {
    const numId = parseInt(node.id.replace('node_', ''), 10);
    nodeIdMap[node.id] = numId;
  }

  const nodes = workflow.nodes.map((n) => {
    const numId = nodeIdMap[n.id];
    return {
      id: numId,
      type: n.type,
      pos: n.position,
      flags: {},
      order: 0,
      mode: 0,
      outputs: [] as any[],
      inputs: [] as any[],
      properties: { ...(n.properties ?? {}) },
    };
  });

  // Build a quick lookup so we can assign slot indices when rebuilding links
  // We need to know the order inputs/outputs appear in the workflow links
  // to reconstruct the slot arrays.  Strategy: scan all links, collect
  // unique (node, slot_name) pairs in discovery order → assign indices.
  const outputSlots: Record<string, Record<string, number>> = {};
  const inputSlots: Record<string, Record<string, number>> = {};

  for (const link of workflow.links) {
    // source_slot on source_node's outputs
    if (!outputSlots[link.source_node]) outputSlots[link.source_node] = {};
    if (!(link.source_slot in outputSlots[link.source_node])) {
      outputSlots[link.source_node][link.source_slot] =
        Object.keys(outputSlots[link.source_node]).length;
    }
    // target_slot on target_node's inputs
    if (!inputSlots[link.target_node]) inputSlots[link.target_node] = {};
    if (!(link.target_slot in inputSlots[link.target_node])) {
      inputSlots[link.target_node][link.target_slot] =
        Object.keys(inputSlots[link.target_node]).length;
    }
  }

  // Populate outputs[] and inputs[] arrays on each node
  for (const node of nodes) {
    const nodeStrId = `node_${node.id}`;
    const outMap = outputSlots[nodeStrId] ?? {};
    const inMap = inputSlots[nodeStrId] ?? {};

    node.outputs = Object.entries(outMap)
      .sort((a, b) => a[1] - b[1])
      .map(([name, idx]) => ({
        name,
        type: 'UNKNOWN',
        links: [],
        slot_index: idx,
      }));

    node.inputs = Object.entries(inMap)
      .sort((a, b) => a[1] - b[1])
      .map(([name, idx]) => ({
        name,
        type: 'UNKNOWN',
        link: null,
        slot_index: idx,
      }));
  }

  // Build the links array as [link_id, src_node_num, src_slot_idx, tgt_node_num, tgt_slot_idx, type]
  const links = workflow.links.map((link) => {
    const srcNumId = nodeIdMap[link.source_node] ?? 0;
    const tgtNumId = nodeIdMap[link.target_node] ?? 0;
    const srcSlotIdx = outputSlots[link.source_node]?.[link.source_slot] ?? 0;
    const tgtSlotIdx = inputSlots[link.target_node]?.[link.target_slot] ?? 0;
    const linkNumId = parseInt(link.id.replace('link_', ''), 10);

    // Extract type from the output slot if available, else 'UNKNOWN'
    const srcNode = nodes.find((n) => n.id === srcNumId);
    const outputDef = srcNode?.outputs?.[srcSlotIdx];
    const linkType = outputDef?.type ?? 'UNKNOWN';

    // Update the node's links references
    if (outputDef) {
      outputDef.links.push(linkNumId);
    }
    const tgtNode = nodes.find((n) => n.id === tgtNumId);
    const inputDef = tgtNode?.inputs?.[tgtSlotIdx];
    if (inputDef) {
      inputDef.link = linkNumId;
    }

    return [linkNumId, srcNumId, srcSlotIdx, tgtNumId, tgtSlotIdx, linkType];
  });

  // Build a properties lookup keyed by string node ID.
  // Merges any widget_values into properties for the execution pipeline.
  const nodeProperties: Record<string, Record<string, any>> = {};
  for (const wfNode of workflow.nodes) {
    const props = { ...(wfNode.properties ?? {}) };
    // Merge widget_values into properties (widget_values takes precedence
    // for keys that appear in both, since they represent the latest state).
    if (wfNode.widget_values) {
      Object.assign(props, wfNode.widget_values);
    }
    nodeProperties[wfNode.id] = props;
  }

  return { nodes, links, nodeProperties };
}

// ─── File I/O ────────────────────────────────────────────────────────────

/**
 * Triggers browser download of workflow as .json
 */
export function exportToFile(
  workflow: TrainflowWorkflow,
  filename?: string,
): void {
  const name = filename ?? `${workflow.metadata.title ?? 'workflow'}.json`;
  const json = JSON.stringify(workflow, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Reads a File object, parses JSON, validates structure, returns workflow.
 */
export async function importFromFile(file: File): Promise<TrainflowWorkflow> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);

        // Basic validation
        if (!parsed || typeof parsed !== 'object') {
          reject(new Error('Invalid workflow JSON: not an object'));
          return;
        }
        if (parsed.trainflow_version !== '1.0.0') {
          reject(
            new Error(
              `Unsupported workflow version: ${parsed.trainflow_version}`,
            ),
          );
          return;
        }
        if (!Array.isArray(parsed.nodes)) {
          reject(new Error('Invalid workflow JSON: missing nodes array'));
          return;
        }
        if (!Array.isArray(parsed.links)) {
          reject(new Error('Invalid workflow JSON: missing links array'));
          return;
        }

        resolve(parsed as TrainflowWorkflow);
      } catch (e) {
        reject(
          new Error(
            `Failed to parse workflow JSON: ${e instanceof Error ? e.message : String(e)}`,
          ),
        );
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

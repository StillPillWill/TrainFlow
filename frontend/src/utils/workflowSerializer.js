/**
 * workflowSerializer — JSON workflow save/load for the graph editor.
 * Handles serialization of nodes + edges to a versioned JSON format,
 * file download/upload for client-side persistence, and validation.
 * Compiled by: Hermes Leaf Compiler v11
 */

const SCHEMA_VERSION = '1.0.0';

/**
 * Serialize graph state to a versioned JSON object.
 * @param {{ nodes: Array, edges: Array }} graph
 * @param {string} [name='Untitled Workflow']
 * @returns {object} Serialized workflow with metadata
 */
export function serializeWorkflow(graph, name = 'Untitled Workflow') {
  const { nodes = [], edges = [] } = graph;
  return {
    trainflow_version: SCHEMA_VERSION,
    name,
    savedAt: new Date().toISOString(),
    nodes: nodes.map(({ id, type, position, data }) => ({
      id,
      type: type ?? 'default',
      position: position ?? { x: 0, y: 0 },
      data: data ?? {},
    })),
    edges: edges.map(({ id, source, target, sourceHandle, targetHandle, animated }) => ({
      id,
      source,
      target,
      sourceHandle: sourceHandle ?? null,
      targetHandle: targetHandle ?? null,
      animated: animated ?? false,
    })),
  };
}

/**
 * Deserialize a JSON workflow object back to graph state.
 * @param {object} json - Parsed workflow JSON
 * @returns {{ nodes: Array, edges: Array }} Graph state ready for the store
 * @throws {Error} If the JSON is invalid or missing required fields
 */
export function deserializeWorkflow(json) {
  if (!json || typeof json !== 'object') {
    throw new Error('Invalid workflow: expected an object');
  }
  if (!Array.isArray(json.nodes)) {
    throw new Error('Invalid workflow: missing or invalid "nodes" array');
  }
  if (!Array.isArray(json.edges)) {
    throw new Error('Invalid workflow: missing or invalid "edges" array');
  }
  return {
    nodes: json.nodes.map(({ id, type, position, data }) => ({
      id: id ?? `node-${Math.random().toString(36).slice(2, 8)}`,
      type: type ?? 'default',
      position: position ?? { x: 0, y: 0 },
      data: data ?? {},
    })),
    edges: json.edges.map(({ id, source, target, sourceHandle, targetHandle, animated }) => ({
      id: id ?? `edge-${Math.random().toString(36).slice(2, 8)}`,
      source,
      target,
      sourceHandle: sourceHandle ?? null,
      targetHandle: targetHandle ?? null,
      animated: animated ?? false,
    })),
  };
}

/**
 * Export workflow as a downloadable JSON file in the browser.
 * @param {{ nodes: Array, edges: Array }} graph
 * @param {string} [filename='workflow.json']
 * @param {string} [name='Untitled Workflow']
 */
export function exportToFile(graph, filename = 'workflow.json', name) {
  const serialized = serializeWorkflow(graph, name);
  const json = JSON.stringify(serialized, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Import workflow from a File object (e.g. from a file input).
 * @param {File} file
 * @returns {Promise<{ nodes: Array, edges: Array, name?: string }>}
 */
export function importFromFile(file) {
  return new Promise((resolve, reject) => {
    if (!(file instanceof File)) {
      reject(new Error('Expected a File object'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result);
        const graph = deserializeWorkflow(json);
        resolve({ ...graph, name: json.name });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

/**
 * Validate a serialized workflow JSON without fully deserializing.
 * @param {object} json
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateWorkflow(json) {
  const errors = [];
  if (!json || typeof json !== 'object') {
    return { valid: false, errors: ['Not an object'] };
  }
  if (!Array.isArray(json.nodes)) {
    errors.push('Missing "nodes" array');
  } else {
    json.nodes.forEach((n, i) => {
      if (!n.id) errors.push(`nodes[${i}]: missing id`);
      if (n.position && (typeof n.position.x !== 'number' || typeof n.position.y !== 'number')) {
        errors.push(`nodes[${i}]: invalid position`);
      }
    });
  }
  if (!Array.isArray(json.edges)) {
    errors.push('Missing "edges" array');
  } else {
    json.edges.forEach((e, i) => {
      if (!e.source) errors.push(`edges[${i}]: missing source`);
      if (!e.target) errors.push(`edges[${i}]: missing target`);
    });
  }
  return { valid: errors.length === 0, errors };
}

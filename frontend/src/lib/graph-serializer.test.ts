import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  serializeGraph,
  deserializeGraph,
  exportToFile,
  importFromFile,
  type TrainflowWorkflow,
} from '../lib/graph-serializer';

// ─── Fixtures ────────────────────────────────────────────────────────────

const emptyLiteGraph = {
  last_node_id: 0,
  last_link_id: 0,
  nodes: [],
  links: [],
};

const sampleLiteGraph = {
  last_node_id: 3,
  last_link_id: 2,
  nodes: [
    {
      id: 1,
      type: 'HuggingFaceModelNode',
      pos: [200, 150],
      size: [200, 80],
      flags: {},
      order: 0,
      mode: 0,
      outputs: [{ name: 'model', type: 'MODEL', links: [1] }],
      inputs: [{ name: 'model_name', type: 'STRING', link: null }],
      properties: { model_name: 'meta-llama/Llama-3-8B' },
    },
    {
      id: 2,
      type: 'OptimizerNode',
      pos: [500, 150],
      size: [200, 80],
      flags: {},
      order: 1,
      mode: 0,
      outputs: [{ name: 'optimizer', type: 'OPTIMIZER', links: [2] }],
      inputs: [
        { name: 'model', type: 'MODEL', link: 1 },
        { name: 'lr', type: 'FLOAT', link: null },
      ],
      properties: { lr: 0.001 },
    },
    {
      id: 3,
      type: 'TrainingLoopNode',
      pos: [800, 150],
      size: [200, 80],
      flags: {},
      order: 2,
      mode: 0,
      outputs: [],
      inputs: [
        { name: 'model', type: 'MODEL', link: null },
        { name: 'optimizer', type: 'OPTIMIZER', link: 2 },
      ],
      properties: { epochs: 10 },
    },
  ],
  links: [
    [1, 1, 0, 2, 0, 'MODEL'],
    [2, 2, 0, 3, 1, 'OPTIMIZER'],
  ],
};

const sampleWorkflow: TrainflowWorkflow = {
  trainflow_version: '1.0.0',
  metadata: {
    title: 'Test Workflow',
    author: 'frontend',
    created_at: '2025-01-01T00:00:00.000Z',
  },
  nodes: [
    {
      id: 'node_1',
      type: 'HuggingFaceModelNode',
      position: [200, 150],
      properties: { model_name: 'meta-llama/Llama-3-8B' },
    },
    {
      id: 'node_2',
      type: 'OptimizerNode',
      position: [500, 150],
      properties: { lr: 0.001 },
    },
    {
      id: 'node_3',
      type: 'TrainingLoopNode',
      position: [800, 150],
      properties: { epochs: 10 },
    },
  ],
  links: [
    {
      id: 'link_1',
      source_node: 'node_1',
      source_slot: 'model',
      target_node: 'node_2',
      target_slot: 'model',
    },
    {
      id: 'link_2',
      source_node: 'node_2',
      source_slot: 'optimizer',
      target_node: 'node_3',
      target_slot: 'optimizer',
    },
  ],
};

// ─── Tests ───────────────────────────────────────────────────────────────

describe('serializeGraph', () => {
  it('returns valid workflow with trainflow_version 1.0.0 for empty graph', () => {
    const result = serializeGraph(emptyLiteGraph);
    expect(result.trainflow_version).toBe('1.0.0');
    expect(result.nodes).toEqual([]);
    expect(result.links).toEqual([]);
    expect(result.metadata.author).toBe('frontend');
    expect(result.metadata.created_at).toBeDefined();
  });

  it('maps node.pos array correctly (not converted to object)', () => {
    const result = serializeGraph(sampleLiteGraph);
    const node1 = result.nodes.find((n) => n.id === 'node_1');
    expect(node1).toBeDefined();
    expect(Array.isArray(node1!.position)).toBe(true);
    expect(node1!.position).toEqual([200, 150]);
  });

  it('resolves slot indices to slot names using node outputs/inputs', () => {
    const result = serializeGraph(sampleLiteGraph);
    // Link 1: node_1 output slot 0 (name: 'model') → node_2 input slot 0 (name: 'model')
    const link1 = result.links.find((l) => l.id === 'link_1');
    expect(link1).toBeDefined();
    expect(link1!.source_slot).toBe('model');
    expect(link1!.target_slot).toBe('model');

    // Link 2: node_2 output slot 0 (name: 'optimizer') → node_3 input slot 1 (name: 'optimizer')
    const link2 = result.links.find((l) => l.id === 'link_2');
    expect(link2).toBeDefined();
    expect(link2!.source_slot).toBe('optimizer');
    expect(link2!.target_slot).toBe('optimizer');
  });

  it('uses provided name as title', () => {
    const result = serializeGraph(emptyLiteGraph, 'My Workflow');
    expect(result.metadata.title).toBe('My Workflow');
  });

  it('defaults title to "Untitled Workflow" when name is omitted', () => {
    const result = serializeGraph(emptyLiteGraph);
    expect(result.metadata.title).toBe('Untitled Workflow');
  });
});

describe('deserializeGraph', () => {
  it('restores numeric ids from "node_N" strings', () => {
    const result = deserializeGraph(sampleWorkflow);
    const ids = result.nodes.map((n) => n.id);
    expect(ids).toEqual([1, 2, 3]);
  });

  it('rebuilds link slot indices from named slots', () => {
    const result = deserializeGraph(sampleWorkflow);
    // link_1: node_1 output 'model' (slot 0) → node_2 input 'model' (slot 0)
    const link1 = result.links.find((l) => l[0] === 1);
    expect(link1).toBeDefined();
    expect(link1![2]).toBe(0); // source slot index
    expect(link1![4]).toBe(0); // target slot index

    // link_2: node_2 output 'optimizer' (slot 0) → node_3 input 'optimizer' (slot 1)
    const link2 = result.links.find((l) => l[0] === 2);
    expect(link2).toBeDefined();
    expect(link2![2]).toBe(0); // source slot index
    expect(link2![4]).toBe(1); // target slot index
  });

  it('restores node properties correctly', () => {
    const result = deserializeGraph(sampleWorkflow);
    const node1 = result.nodes.find((n) => n.id === 1);
    expect(node1!.properties).toEqual({ model_name: 'meta-llama/Llama-3-8B' });
  });

  it('restores pos as array', () => {
    const result = deserializeGraph(sampleWorkflow);
    const node1 = result.nodes.find((n) => n.id === 1);
    expect(node1!.pos).toEqual([200, 150]);
  });
});

describe('round-trip', () => {
  it('serializeGraph → deserializeGraph produces compatible structure', () => {
    const serialized = serializeGraph(sampleLiteGraph, 'Round Trip Test');
    const deserialized = deserializeGraph(serialized);

    // Should have same number of nodes
    expect(deserialized.nodes.length).toBe(sampleLiteGraph.nodes.length);

    // Should have same number of links
    expect(deserialized.links.length).toBe(sampleLiteGraph.links.length);

    // Node types should match
    for (let i = 0; i < sampleLiteGraph.nodes.length; i++) {
      expect(deserialized.nodes[i].type).toBe(
        sampleLiteGraph.nodes[i].type,
      );
      expect(deserialized.nodes[i].id).toBe(sampleLiteGraph.nodes[i].id);
      expect(deserialized.nodes[i].pos).toEqual(sampleLiteGraph.nodes[i].pos);
      expect(deserialized.nodes[i].properties).toEqual(
        sampleLiteGraph.nodes[i].properties,
      );
    }

    // Link structure should match
    for (let i = 0; i < sampleLiteGraph.links.length; i++) {
      const orig = sampleLiteGraph.links[i];
      const roundtripped = deserialized.links[i];
      expect(roundtripped[0]).toBe(orig[0]); // link_id
      expect(roundtripped[1]).toBe(orig[1]); // source_node
      expect(roundtripped[2]).toBe(orig[2]); // source_slot
      expect(roundtripped[3]).toBe(orig[3]); // target_node
      expect(roundtripped[4]).toBe(orig[4]); // target_slot
    }
  });
});

describe('importFromFile', () => {
  it('rejects non-JSON files', async () => {
    const file = new File(['not json at all'], 'bad.txt', {
      type: 'text/plain',
    });
    await expect(importFromFile(file)).rejects.toThrow('Failed to parse');
  });

  it('rejects JSON missing required fields', async () => {
    const file = new File(
      [JSON.stringify({ foo: 'bar' })],
      'bad.json',
      { type: 'application/json' },
    );
    await expect(importFromFile(file)).rejects.toThrow();
  });

  it('resolves valid workflow JSON', async () => {
    const json = JSON.stringify(sampleWorkflow);
    const file = new File([json], 'workflow.json', {
      type: 'application/json',
    });
    const result = await importFromFile(file);
    expect(result.trainflow_version).toBe('1.0.0');
    expect(result.nodes.length).toBe(3);
    expect(result.links.length).toBe(2);
  });
});

describe('exportToFile', () => {
  it('creates a downloadable blob and triggers click', () => {
    const clickSpy = vi.fn();
    const appendChildSpy = vi.fn();
    const removeChildSpy = vi.fn();

    // Mock DOM methods
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    URL.revokeObjectURL = vi.fn();

    const origCreateElement = document.createElement.bind(document);
    document.createElement = vi.fn((tag: string) => {
      if (tag === 'a') {
        return {
          href: '',
          download: '',
          click: clickSpy,
        } as any;
      }
      return origCreateElement(tag);
    });
    document.body.appendChild = appendChildSpy;
    document.body.removeChild = removeChildSpy;

    exportToFile(sampleWorkflow, 'test-export.json');

    expect(clickSpy).toHaveBeenCalled();
    expect(appendChildSpy).toHaveBeenCalled();
    expect(removeChildSpy).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalled();

    // Restore
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    document.createElement = origCreateElement;
  });
});

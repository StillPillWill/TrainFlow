// workflow-persistence.test.ts — Tests for workflow persistence module
// Compiled by: Hermes Leaf Compiler v12

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies
vi.mock('./graph-serializer', () => ({
  serializeGraph: vi.fn(() => ({
    trainflow_version: '1.0.0',
    metadata: { title: 'Untitled Workflow', author: 'frontend', created_at: '' },
    nodes: [],
    links: [],
  })),
  deserializeGraph: vi.fn(),
  exportToFile: vi.fn(),
  importFromFile: vi.fn(),
}));

vi.mock('./state-store', () => ({
  useAppStore: {
    getState: vi.fn(() => ({
      graphNodes: [{ id: 1, type: 'test' }],
      graphEdges: [{ id: 'e1', from: 1, to: 2 }],
      setGraphNodes: vi.fn(),
      setGraphEdges: vi.fn(),
      selectNode: vi.fn(),
      selectEdge: vi.fn(),
    })),
  },
}));

import {
  setupAutoSave,
  loadAutoSave,
  clearAutoSave,
  saveWorkflow,
  loadWorkflow,
  newWorkflow,
} from './workflow-persistence';
import { useAppStore } from './state-store';

describe('workflow-persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('setupAutoSave', () => {
    it('returns a function (cleanup)', () => {
      const cleanup = setupAutoSave(1000);
      expect(typeof cleanup).toBe('function');
      cleanup();
    });

    it('writes to localStorage key trainflow-autosave', async () => {
      vi.useFakeTimers();
      const cleanup = setupAutoSave(100);
      vi.advanceTimersByTime(150);
      const raw = localStorage.getItem('trainflow-autosave');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed.trainflow_version).toBe('1.0.0');
      cleanup();
      vi.useRealTimers();
    });

    it('does NOT write to trainflow-state', async () => {
      vi.useFakeTimers();
      const cleanup = setupAutoSave(100);
      vi.advanceTimersByTime(150);
      expect(localStorage.getItem('trainflow-state')).toBeNull();
      cleanup();
      vi.useRealTimers();
    });
  });

  describe('loadAutoSave', () => {
    it('returns null when no auto-save exists', () => {
      expect(loadAutoSave()).toBeNull();
    });

    it('returns parsed workflow when auto-save exists', () => {
      const workflow = { trainflow_version: '1.0.0', metadata: {}, nodes: [], links: [] };
      localStorage.setItem('trainflow-autosave', JSON.stringify(workflow));
      const result = loadAutoSave();
      expect(result).toEqual(workflow);
    });

    it('returns null on invalid JSON', () => {
      localStorage.setItem('trainflow-autosave', 'not-json{{{');
      expect(loadAutoSave()).toBeNull();
    });
  });

  describe('clearAutoSave', () => {
    it('removes the localStorage key', () => {
      localStorage.setItem('trainflow-autosave', '{"test":true}');
      clearAutoSave();
      expect(localStorage.getItem('trainflow-autosave')).toBeNull();
    });
  });

  describe('saveWorkflow', () => {
    it('calls exportToFile with serialized graph', async () => {
      const { exportToFile } = await import('./graph-serializer');
      saveWorkflow('my-workflow');
      expect(exportToFile).toHaveBeenCalledTimes(1);
      const [workflow, name] = (exportToFile as any).mock.calls[0];
      expect(workflow.trainflow_version).toBe('1.0.0');
      expect(name).toBe('my-workflow');
    });
  });

  describe('loadWorkflow', () => {
    it('with valid file updates store nodes and edges', async () => {
      const { importFromFile } = await import('./graph-serializer');
      const mockFile = new File(['{}'], 'test.json', { type: 'application/json' });
      (importFromFile as any).mockResolvedValue({
        trainflow_version: '1.0.0',
        metadata: {},
        nodes: [{ id: 'node_1', type: 'test', position: [0, 0], properties: {} }],
        links: [],
      });
      const state = (useAppStore.getState as any)();
      await loadWorkflow(mockFile);
      expect(state.setGraphNodes).toHaveBeenCalled();
      expect(state.setGraphEdges).toHaveBeenCalled();
    });

    it('with invalid file throws error', async () => {
      const { importFromFile } = await import('./graph-serializer');
      const mockFile = new File(['{}'], 'bad.json', { type: 'application/json' });
      (importFromFile as any).mockResolvedValue({ foo: 'bar' });
      await expect(loadWorkflow(mockFile)).rejects.toThrow('Invalid workflow file');
    });
  });

  describe('newWorkflow', () => {
    it('clears store graph state and auto-save', () => {
      localStorage.setItem('trainflow-autosave', '{"test":true}');
      const state = (useAppStore.getState as any)();
      newWorkflow();
      expect(state.setGraphNodes).toHaveBeenCalledWith([]);
      expect(state.setGraphEdges).toHaveBeenCalledWith([]);
      expect(state.selectNode).toHaveBeenCalledWith(null);
      expect(state.selectEdge).toHaveBeenCalledWith(null);
      expect(localStorage.getItem('trainflow-autosave')).toBeNull();
    });
  });
});

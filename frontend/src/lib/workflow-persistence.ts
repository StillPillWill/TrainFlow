// workflow-persistence.ts — Auto-save, manual save/load, and new workflow management
// Compiled by: Hermes Leaf Compiler v12

import { serializeGraph, exportToFile, importFromFile, type TrainflowWorkflow } from './graph-serializer';
import { useAppStore } from './state-store';

const AUTOSAVE_KEY = 'trainflow-autosave';
/**
 * Immediately saves current graph state to localStorage (same format as auto-save).
 * Called by Ctrl+S shortcut.
 */
export function saveToAutoSave(): void {
  try {
    const state = useAppStore.getState();
    const graphData = { nodes: state.graph.nodes, links: state.graph.edges };
    const workflow = serializeGraph(graphData);
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(workflow));
    console.log('[workflow-persistence] Saved to localStorage');
  } catch (e) {
    console.error('[workflow-persistence] Save error:', e);
  }
}

const DEFAULT_AUTOSAVE_INTERVAL = 30_000;

/**
 * Starts auto-save interval. Every `intervalMs` ms:
 * 1. Gets current graph data from useAppStore
 * 2. Serializes via serializeGraph()
 * 3. Saves to localStorage key 'trainflow-autosave'
 * Returns cleanup function to stop the interval.
 */
export function setupAutoSave(intervalMs: number = DEFAULT_AUTOSAVE_INTERVAL): () => void {
  const intervalId = setInterval(() => {
    try {
      const state = useAppStore.getState();
      const graphData = { nodes: state.graph.nodes, links: state.graph.edges };
      const workflow = serializeGraph(graphData);
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(workflow));
    } catch (e) {
      console.error('[workflow-persistence] Auto-save error:', e);
    }
  }, intervalMs);

  return () => clearInterval(intervalId);
}

/**
 * Loads and returns the last auto-saved workflow from localStorage.
 * Returns null if no auto-save exists or if parsing fails.
 */
export function loadAutoSave(): TrainflowWorkflow | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TrainflowWorkflow;
  } catch (e) {
    console.error('[workflow-persistence] Failed to parse auto-save:', e);
    return null;
  }
}

/**
 * Removes the auto-save entry from localStorage.
 */
export function clearAutoSave(): void {
  localStorage.removeItem(AUTOSAVE_KEY);
}

/**
 * Triggers browser download of current graph as .json file.
 * Uses exportToFile from graph-serializer.
 */
export function saveWorkflow(name?: string): void {
  const state = useAppStore.getState();
  const graphData = { nodes: state.graph.nodes, links: state.graph.edges };
  const workflow = serializeGraph(graphData, name);
  exportToFile(workflow, name);
}

/**
 * Reads file, deserializes, and updates the Zustand store.
 * Calls useAppStore.getState().setGraphNodes() and setGraphEdges().
 * Throws on invalid workflow.
 */
export async function loadWorkflow(file: File): Promise<void> {
  const workflow = await importFromFile(file);
  if (!workflow || !Array.isArray(workflow.nodes) || !Array.isArray(workflow.links)) {
    throw new Error('Invalid workflow file: missing nodes or links array');
  }
  const state = useAppStore.getState();
  state.setGraphNodes(workflow.nodes);
  state.setGraphEdges(workflow.links);
}

/**
 * Clears the canvas by resetting the Zustand store graph state.
 * Clears selection and removes auto-save from localStorage.
 */
export function newWorkflow(): void {
  const state = useAppStore.getState();
  state.setGraphNodes([]);
  state.setGraphEdges([]);
  state.selectNode(null);
  state.selectEdge(null);
  clearAutoSave();
}

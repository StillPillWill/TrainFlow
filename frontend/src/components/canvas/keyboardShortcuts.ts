// keyboardShortcuts.ts — ComfyUI-style keyboard shortcuts for LiteGraph canvas
// Canvas: LiteGraph canvas for TrainFlow node editor
// Compiled by: Hermes Leaf Compiler v12

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGraph = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCanvas = any;

import { saveToAutoSave } from '../../lib/workflow-persistence';
import LG from 'litegraph.js/build/litegraph.js';
// Vite CJS interop: namespace methods (createNode, registerNodeType) live on LG.LiteGraph
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LiteGraph: any = (LG as any).LiteGraph ?? LG;

// ── Undo/Redo history stack ────────────────────────────────────────────────
const MAX_HISTORY = 50;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let undoStack: any[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let redoStack: any[] = [];
let isRestoring = false; // guard to prevent pushing during restore

/**
 * Push the current graph state onto the undo stack.
 * Called automatically on every graph-change event.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function pushToHistory(graph: AnyGraph): void {
  if (isRestoring) return;
  const state = graph.serialize();
  undoStack.push(state);
  if (undoStack.length > MAX_HISTORY) {
    undoStack.shift();
  }
  // Any new action clears the redo stack
  redoStack = [];
}

/**
 * Clear both stacks — call when a new workflow is loaded.
 */
export function resetHistory(): void {
  undoStack = [];
  redoStack = [];
}

// ── Keyboard shortcuts ─────────────────────────────────────────────────────

/**
 * Sets up keyboard shortcuts matching ComfyUI behavior:
 * - Delete/Backspace: remove selected nodes
 * - Ctrl+A: select all nodes
 * - Ctrl+C: copy selected nodes
 * - Ctrl+V: paste nodes with offset
 * - Ctrl+Z: undo
 * - Ctrl+Shift+Z / Ctrl+Y: redo
 * - Ctrl+S: save workflow
 * - Space: reset view (fit to screen)
 *
 * Also registers graph-change listeners for undo history.
 *
 * Returns a cleanup function to remove the event listener.
 */
export function setupKeyboardShortcuts(
  graph: AnyGraph,
  canvas: AnyCanvas,
): () => void {
  // ── Register graph-change listeners for undo history ───────────────────
  // Chain onto existing callbacks (set by LiteGraphCanvas) so we don't
  // overwrite the store-sync logic.

  const prevOnNodeAdded = graph.onNodeAdded;
  const prevOnNodeRemoved = graph.onNodeRemoved;
  const prevOnConnectionChange = graph.onConnectionChange;

  graph.onNodeAdded = (node: any) => {
    if (prevOnNodeAdded) prevOnNodeAdded(node);
    setTimeout(() => pushToHistory(graph), 0);
  };
  graph.onNodeRemoved = (node: any) => {
    if (prevOnNodeRemoved) prevOnNodeRemoved(node);
    setTimeout(() => pushToHistory(graph), 0);
  };
  graph.onConnectionChange = () => {
    if (prevOnConnectionChange) prevOnConnectionChange();
    setTimeout(() => pushToHistory(graph), 0);
  };

  // Track node position changes — patch each node's onNodeMoved
  const patchNodeMove = (node: any) => {
    if (node._undoPatched) return;
    node._undoPatched = true;
    const origOnMoved = node.onNodeMoved;
    node.onNodeMoved = function (...args: any[]) {
      if (origOnMoved) origOnMoved.apply(this, args);
      if (!isRestoring) {
        setTimeout(() => pushToHistory(graph), 0);
      }
    };
  };

  // Patch existing nodes
  if (graph._nodes) {
    for (const node of graph._nodes) {
      patchNodeMove(node);
    }
  }

  // Patch nodes added in the future — chain onto the onNodeAdded we just set
  const currentOnNodeAdded = graph.onNodeAdded;
  graph.onNodeAdded = (node: any) => {
    if (currentOnNodeAdded) currentOnNodeAdded(node);
    patchNodeMove(node);
  };

  // ── Keyboard handler ──────────────────────────────────────────────────
  const handler = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    // Don't intercept when typing in inputs
    if (
      target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
    ) {
      return;
    }

    const ctrl = e.ctrlKey || e.metaKey;

    // Delete / Backspace — remove selected nodes
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const selected = canvas.selected_nodes;
      if (selected && Object.keys(selected).length > 0) {
        for (const id in selected) {
          graph.remove(selected[id]);
        }
        canvas.deselectAll();
        graph.setDirty(true, true);
        e.preventDefault();
      }
    }

    // Ctrl+A — select all
    if (ctrl && e.key === 'a') {
      const nodes = graph._nodes;
      if (nodes) {
        for (const node of nodes) {
          canvas.selectNode(node, true);
        }
      }
      e.preventDefault();
    }

    // Ctrl+C — copy selected nodes to clipboard
    if (ctrl && e.key === 'c') {
      const selected = canvas.selected_nodes;
      if (selected && Object.keys(selected).length > 0) {
        const serialized: any[] = [];
        for (const id in selected) {
          serialized.push(selected[id].serialize());
        }
        (window as any).__tf_clipboard = serialized;
      }
      e.preventDefault();
    }

    // Ctrl+V — paste nodes with 40px offset
    if (ctrl && e.key === 'v') {
      const clipboard = (window as any).__tf_clipboard;
      if (clipboard && clipboard.length > 0) {
        const offsetX = 40;
        const offsetY = 40;
        canvas.deselectAll();
        for (const data of clipboard) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const node = (LiteGraph as any).createNode(data.type);
          if (node) {
            node.pos = [data.pos[0] + offsetX, data.pos[1] + offsetY];
            node.properties = { ...data.properties };
            graph.add(node);
            canvas.selectNode(node, true);
          }
        }
        // Update clipboard positions for consecutive pastes
        (window as any).__tf_clipboard = clipboard.map((d: any) => ({
          ...d,
          pos: [d.pos[0] + offsetX, d.pos[1] + offsetY],
        }));
        graph.setDirty(true, true);
      }
      e.preventDefault();
    }

    // Ctrl+Z — undo
    if (ctrl && e.key === 'z' && !e.shiftKey) {
      if (undoStack.length === 0) return;
      isRestoring = true;
      try {
        // Save current state to redo stack
        const currentState = graph.serialize();
        redoStack.push(currentState);

        // Pop from undo stack and restore
        const prevState = undoStack.pop();
        graph.configure(prevState);
        graph.setDirty(true, true);
      } finally {
        isRestoring = false;
      }
      e.preventDefault();
    }

    // Ctrl+Shift+Z or Ctrl+Y — redo
    if ((ctrl && e.shiftKey && e.key === 'z') || (ctrl && e.key === 'y')) {
      if (redoStack.length === 0) return;
      isRestoring = true;
      try {
        // Save current state to undo stack
        const currentState = graph.serialize();
        undoStack.push(currentState);

        // Pop from redo stack and restore
        const nextState = redoStack.pop();
        graph.configure(nextState);
        graph.setDirty(true, true);
      } finally {
        isRestoring = false;
      }
      e.preventDefault();
    }

    // Ctrl+S — save workflow to localStorage
    if (ctrl && e.key === 's') {
      saveToAutoSave();
      e.preventDefault();
    }

    // Space — reset view to origin
    if (e.key === ' ') {
      const ds = canvas.ds;
      if (ds && typeof ds.reset === 'function') {
        ds.reset();
      }
      graph.setDirty(true, true);
      e.preventDefault();
    }
  };

  window.addEventListener('keydown', handler);

  // Return cleanup function
  return () => {
    window.removeEventListener('keydown', handler);
    // Restore original graph callbacks
    graph.onNodeAdded = prevOnNodeAdded;
    graph.onNodeRemoved = prevOnNodeRemoved;
    graph.onConnectionChange = prevOnConnectionChange;
  };
}

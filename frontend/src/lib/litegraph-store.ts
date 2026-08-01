// litegraph-store.ts — Shared canvas/undo references
// Replaces window.__tf_lg_canvas globals
import { create } from 'zustand';

interface LiteGraphStore {
  canvas: any | null;
  graph: any | null;
  setCanvas: (canvas: any) => void;
  setGraph: (graph: any) => void;
  undo: () => void;
  redo: () => void;
}

export const useLiteGraphStore = create<LiteGraphStore>((set, get) => ({
  canvas: null,
  graph: null,
  setCanvas: (canvas) => { set({ canvas, graph: canvas?.graph || null }); },
  setGraph: (graph) => set({ graph }),
  undo: () => {
    const g = get().graph;
    if (g) { g.undo(); g.setDirty(true, true); }
  },
  redo: () => {
    const g = get().graph;
    if (g) { g.redo(); g.setDirty(true, true); }
  },
}));
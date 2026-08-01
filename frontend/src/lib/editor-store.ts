// editor-store.ts — Central state for the unified editor system
import { create } from 'zustand';

export type EditorMode = 'properties' | 'code' | 'settings' | 'help';

export interface EditorState {
  // Panel state
  isOpen: boolean;
  mode: EditorMode;
  width: number;
  
  // Selection state
  selectedNodeId: string | null;
  selectedNodeIds: string[];
  
  // Code editor state
  codeContent: string;
  codeLanguage: 'python' | 'json' | 'yaml';
  codeErrors: { line: number; message: string }[];
  
  // Workflow state
  isDirty: boolean;
  lastSaved: number | null;
  
  // Undo/Redo
  undoStack: any[];
  redoStack: any[];
  canUndo: boolean;
  canRedo: boolean;
}

export interface EditorActions {
  // Panel
  open: () => void;
  close: () => void;
  toggle: () => void;
  setMode: (mode: EditorMode) => void;
  setWidth: (width: number) => void;
  
  // Selection
  selectNode: (nodeId: string | null) => void;
  selectNodes: (nodeIds: string[]) => void;
  
  // Code
  setCode: (content: string) => void;
  setCodeErrors: (errors: { line: number; message: string }[]) => void;
  
  // Workflow
  markDirty: () => void;
  markSaved: () => void;
  
  // Undo/Redo
  pushUndo: (state: any) => void;
  undo: () => any | null;
  redo: () => any | null;
  clearHistory: () => void;
}

export const useEditorStore = create<EditorState & EditorActions>((set, get) => ({
  // Initial state
  isOpen: false,
  mode: 'properties',
  width: 320,
  selectedNodeId: null,
  selectedNodeIds: [],
  codeContent: '',
  codeLanguage: 'python',
  codeErrors: [],
  isDirty: false,
  lastSaved: null,
  undoStack: [],
  redoStack: [],
  canUndo: false,
  canRedo: false,

  // Panel actions
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((s) => ({ isOpen: !s.isOpen })),
  setMode: (mode) => set({ mode }),
  setWidth: (width) => set({ width: Math.max(200, Math.min(600, width)) }),

  // Selection actions
  selectNode: (nodeId) => set({ selectedNodeId: nodeId, selectedNodeIds: nodeId ? [nodeId] : [] }),
  selectNodes: (nodeIds) => set({ selectedNodeIds: nodeIds, selectedNodeId: nodeIds[0] || null }),

  // Code actions
  setCode: (content) => set({ codeContent: content, isDirty: true }),
  setCodeErrors: (errors) => set({ codeErrors: errors }),

  // Workflow actions
  markDirty: () => set({ isDirty: true }),
  markSaved: () => set({ isDirty: false, lastSaved: Date.now() }),

  // Undo/Redo actions
  pushUndo: (state) => set((s) => ({
    undoStack: [...s.undoStack.slice(-99), state],
    redoStack: [],
    canUndo: true,
    canRedo: false,
  })),
  undo: () => {
    const { undoStack } = get();
    if (undoStack.length === 0) return null;
    const state = undoStack[undoStack.length - 1];
    set((s) => ({
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, state],
      canUndo: s.undoStack.length > 1,
      canRedo: true,
    }));
    return state;
  },
  redo: () => {
    const { redoStack } = get();
    if (redoStack.length === 0) return null;
    const state = redoStack[redoStack.length - 1];
    set((s) => ({
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, state],
      canUndo: true,
      canRedo: s.redoStack.length > 1,
    }));
    return state;
  },
  clearHistory: () => set({ undoStack: [], redoStack: [], canUndo: false, canRedo: false }),
}));

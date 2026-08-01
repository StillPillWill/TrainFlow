/* ═══════════════════════════════════════════════════════════════════════════
   workflow-tabs.ts — Workflow tab management
   Stores multiple open workflows and switches between them.
   Each tab holds its own serialized graph state.
   ═══════════════════════════════════════════════════════════════════════════ */

import { create } from 'zustand';

export interface WorkflowTab {
  id: string;
  name: string;
  graphData: any | null;  // serialized graph state (nodes + links)
  isActive: boolean;
  createdAt: number;
  modifiedAt: number;
}

interface WorkflowTabsState {
  tabs: WorkflowTab[];
  activeTabId: string | null;

  createTab: (name?: string) => string;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  renameTab: (id: string, name: string) => void;
  saveCurrentGraph: (graphData: any) => void;
  getActiveGraph: () => any | null;
}

let tabCounter = 0;

export const useWorkflowTabs = create<WorkflowTabsState>((set, get) => ({
  tabs: [],
  activeTabId: null,

  createTab: (name?: string) => {
    const id = `tab_${++tabCounter}_${Date.now()}`;
    const tab: WorkflowTab = {
      id,
      name: name || `Workflow ${tabCounter}`,
      graphData: null,
      isActive: true,
      createdAt: Date.now(),
      modifiedAt: Date.now(),
    };
    set((s) => ({
      tabs: [...s.tabs.map(t => ({ ...t, isActive: false })), { ...tab, isActive: true }],
      activeTabId: id,
    }));
    return id;
  },

  closeTab: (id: string) => {
    set((s) => {
      const remaining = s.tabs.filter(t => t.id !== id);
      if (remaining.length === 0) {
        const newId = `tab_${++tabCounter}_${Date.now()}`;
        return {
          tabs: [{ id: newId, name: 'Untitled', graphData: null, isActive: true, createdAt: Date.now(), modifiedAt: Date.now() }],
          activeTabId: newId,
        };
      }
      const newActive = s.activeTabId === id ? remaining[remaining.length - 1].id : s.activeTabId;
      return { tabs: remaining.map(t => ({ ...t, isActive: t.id === newActive })), activeTabId: newActive };
    });
  },

  setActiveTab: (id: string) => {
    set((s) => ({
      tabs: s.tabs.map(t => ({ ...t, isActive: t.id === id })),
      activeTabId: id,
    }));
  },

  renameTab: (id: string, name: string) => {
    set((s) => ({ tabs: s.tabs.map(t => t.id === id ? { ...t, name, modifiedAt: Date.now() } : t) }));
  },

  saveCurrentGraph: (graphData: any) => {
    const { activeTabId } = get();
    if (!activeTabId) return;
    set((s) => ({
      tabs: s.tabs.map(t => t.id === activeTabId ? { ...t, graphData, modifiedAt: Date.now() } : t),
    }));
  },

  getActiveGraph: () => {
    const { tabs, activeTabId } = get();
    const tab = tabs.find(t => t.id === activeTabId);
    return tab?.graphData || null;
  },
}));

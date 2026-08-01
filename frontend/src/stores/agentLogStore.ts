import { create } from 'zustand';

export type LogType = 'info' | 'success' | 'warning' | 'error';

export interface LogEntry {
  id: string;
  timestamp: number;
  type: LogType;
  message: string;
}

interface AgentLogState {
  entries: LogEntry[];
  addEntry: (type: LogType, message: string) => void;
  clearEntries: () => void;
}

const MAX_ENTRIES = 500;

export const useAgentLogStore = create<AgentLogState>((set) => ({
  entries: [],
  addEntry: (type, message) =>
    set((state) => ({
      entries: [
        ...state.entries,
        { id: `${Date.now()}-${state.entries.length}`, timestamp: Date.now(), type, message },
      ].slice(-MAX_ENTRIES),
    })),
  clearEntries: () => set({ entries: [] }),
}));

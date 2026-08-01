import { create } from 'zustand';

const MAX_HISTORY = 200;

const initialState = {
  loss: 0,
  learningRate: 0,
  vramUsed: 0,
  vramTotal: 0,
  step: 0,
  epoch: 0,
  metricsHistory: [],
  lastUpdate: null,
};

export const useTelemetryStore = create((set) => ({
  ...initialState,

  updateMetrics: (data) =>
    set((state) => {
      const timestamp = Date.now();
      const next = { ...state, ...data, lastUpdate: timestamp };
      const historyEntry = {
        timestamp,
        loss: data.loss ?? state.loss,
        learningRate: data.learningRate ?? state.learningRate,
        vramUsed: data.vramUsed ?? state.vramUsed,
        step: data.step ?? state.step,
      };
      next.metricsHistory = [...state.metricsHistory, historyEntry].slice(-MAX_HISTORY);
      return next;
    }),

  resetMetrics: () => set({ ...initialState, metricsHistory: [] }),
}));

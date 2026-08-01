// state-store.ts — Unified Zustand Store for TrainFlow
// Compiled by: Hermes Leaf Compiler v12

import { create, type StateCreator } from 'zustand';
import { persist } from 'zustand/middleware';

// --- Types ---

export interface GraphNode {
  id: string;
  type: string;
  position: [number, number];
  properties: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source_node: string;
  source_slot: string;
  target_node: string;
  target_slot: string;
}

export interface AppState {
  graph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
    selectedNodeId: string | null;
    selectedEdgeId: string | null;
  };
  connection: {
    status: 'disconnected' | 'connecting' | 'connected' | 'reconnecting';
    reconnectCount: number;
  };
  kernel: {
    vramUsedMb: number;
    vramTotalMb: number;
    stepCount: number;
    status: string;
  };
  metrics: {
    lossHistory: { timestamp: number; loss: number; step: number }[];
    currentLoss: number;
    currentLr: number;
  };
  agent: {
    actions: {
      id: string;
      agentId: string;
      action: string;
      target: string;
      result: string;
      timestamp: number;
    }[];
    isConnected: boolean;
  };
  variables: {
    id: string;
    name: string;
    type: 'number' | 'string' | 'boolean';
    defaultValue: string | number | boolean;
    value: string | number | boolean;
  }[];
  ui: {
    leftSidebarOpen: boolean;
    rightSidebarOpen: boolean;
    propertyPanelOpen: boolean;
    consoleOpen: boolean;
  };
  console: {
    logs: {
      id: string;
      message: string;
      severity: 'info' | 'warning' | 'error' | 'success';
      timestamp: number;
      node?: string;
    }[];
  };
  workflow: {
    name: string;
  };
}

export interface AppActions {
  setGraphNodes: (nodes: GraphNode[]) => void;
  setGraphEdges: (edges: GraphEdge[]) => void;
  selectNode: (nodeId: string | null) => void;
  selectEdge: (edgeId: string | null) => void;
  /** Update a single property on a node (widget value persistence). */
  updateNodeProperty: (nodeId: string, propertyName: string, value: unknown) => void;
  setConnectionStatus: (status: AppState['connection']['status']) => void;
  incrementReconnect: () => void;
  resetReconnect: () => void;
  updateKernelState: (state: Partial<AppState['kernel']>) => void;
  addMetric: (entry: { loss: number; step: number }) => void;
  clearMetrics: () => void;
  addAgentAction: (
    action: Omit<AppState['agent']['actions'][0], 'id' | 'timestamp'>,
  ) => void;
  setAgentConnected: (connected: boolean) => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  togglePropertyPanel: () => void;
  toggleConsole: () => void;
  addConsoleLog: (log: { message: string; severity: 'info' | 'warning' | 'error' | 'success'; node?: string }) => void;
  clearConsoleLogs: () => void;
  setWorkflowName: (name: string) => void;
  addVariable: (v: Omit<AppState['variables'][0], 'id'>) => void;
  removeVariable: (id: string) => void;
  updateVariable: (id: string, patch: Partial<Omit<AppState['variables'][0], 'id'>>) => void;
  setVariableValue: (id: string, value: string | number | boolean) => void;
}

// --- Store ---

let actionIdCounter = 0;

type PersistedState = Partial<Pick<AppState, 'graph' | 'ui' | 'variables'>>;

const storeCreator: StateCreator<AppState & AppActions, [], [["zustand/persist", PersistedState]]> = (set) => ({
  // Initial state
  graph: {
    nodes: [],
    edges: [],
    selectedNodeId: null,
    selectedEdgeId: null,
  },
  connection: {
    status: 'disconnected',
    reconnectCount: 0,
  },
  kernel: {
    vramUsedMb: 0,
    vramTotalMb: 0,
    stepCount: 0,
    status: 'idle',
  },
  metrics: {
    lossHistory: [],
    currentLoss: 0,
    currentLr: 0,
  },
  agent: {
    actions: [],
    isConnected: false,
  },
  variables: [],
  ui: {
    leftSidebarOpen: true,
    rightSidebarOpen: true,
    propertyPanelOpen: false,
    consoleOpen: false,
  },
  console: {
    logs: [],
  },
  workflow: {
    name: 'Untitled Workflow',
  },

  // Graph actions
  setGraphNodes: (nodes) =>
    set((state) => ({ graph: { ...state.graph, nodes } })),
  setGraphEdges: (edges) =>
    set((state) => ({ graph: { ...state.graph, edges } })),
  selectNode: (nodeId) =>
    set((state) => ({
      graph: { ...state.graph, selectedNodeId: nodeId },
    })),
  selectEdge: (edgeId) =>
    set((state) => ({
      graph: { ...state.graph, selectedEdgeId: edgeId },
    })),
  updateNodeProperty: (nodeId, propertyName, value) =>
    set((state) => ({
      graph: {
        ...state.graph,
        nodes: state.graph.nodes.map((n) =>
          n.id === nodeId
            ? { ...n, properties: { ...n.properties, [propertyName]: value } }
            : n,
        ),
      },
    })),

  // Connection actions
  setConnectionStatus: (status) =>
    set((state) => ({
      connection: { ...state.connection, status },
    })),
  incrementReconnect: () =>
    set((state) => ({
      connection: {
        ...state.connection,
        reconnectCount: state.connection.reconnectCount + 1,
      },
    })),
  resetReconnect: () =>
    set((state) => ({
      connection: { ...state.connection, reconnectCount: 0 },
    })),

  // Kernel actions
  updateKernelState: (kernelState) =>
    set((state) => ({
      kernel: { ...state.kernel, ...kernelState },
    })),

  // Metrics actions
  addMetric: (entry) =>
    set((state) => ({
      metrics: {
        ...state.metrics,
        lossHistory: [
          ...state.metrics.lossHistory,
          { ...entry, timestamp: Date.now() },
        ],
        currentLoss: entry.loss,
      },
    })),
  clearMetrics: () =>
    set((state) => ({
      metrics: {
        ...state.metrics,
        lossHistory: [],
        currentLoss: 0,
      },
    })),

  // Agent actions
  addAgentAction: (action) =>
    set((state) => ({
      agent: {
        ...state.agent,
        actions: [
          {
            ...action,
            id: `action-${++actionIdCounter}-${Date.now()}`,
            timestamp: Date.now(),
          },
          ...state.agent.actions,
        ],
      },
    })),
  setAgentConnected: (connected) =>
    set((state) => ({
      agent: { ...state.agent, isConnected: connected },
    })),

  // UI actions
  addVariable: (v) =>
    set((state) => ({
      variables: [...state.variables, { ...v, id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }],
    })),
  removeVariable: (id) =>
    set((state) => ({
      variables: state.variables.filter((v) => v.id !== id),
    })),
  updateVariable: (id, patch) =>
    set((state) => ({
      variables: state.variables.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    })),
  setVariableValue: (id, value) =>
    set((state) => ({
      variables: state.variables.map((v) => (v.id === id ? { ...v, value } : v)),
    })),
  toggleLeftSidebar: () =>
    set((state) => ({
      ui: { ...state.ui, leftSidebarOpen: !state.ui.leftSidebarOpen },
    })),
  toggleRightSidebar: () =>
    set((state) => ({
      ui: { ...state.ui, rightSidebarOpen: !state.ui.rightSidebarOpen },
    })),
  togglePropertyPanel: () =>
    set((state: AppState & AppActions) => ({
      ui: {
        ...state.ui,
        propertyPanelOpen: !state.ui.propertyPanelOpen,
      },
    })),
  toggleConsole: () =>
    set((state: AppState & AppActions) => ({
      ui: { ...state.ui, consoleOpen: !state.ui.consoleOpen },
    })),
  addConsoleLog: (log) =>
    set((state: AppState & AppActions) => ({
      console: {
        ...state.console,
        logs: [
          {
            ...log,
            id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: Date.now(),
          },
          ...state.console.logs,
        ],
      },
    })),
  clearConsoleLogs: () =>
    set((state: AppState & AppActions) => ({
      console: { ...state.console, logs: [] },
    })),
  setWorkflowName: (name) =>
    set((state) => ({
      workflow: { ...state.workflow, name },
    })),
});

export const useAppStore = create<AppState & AppActions>()(
  persist(storeCreator, {
    name: 'trainflow-state',
    partialize: (state: AppState & AppActions) => ({
      graph: state.graph,
      ui: state.ui,
      workflow: state.workflow,
      variables: state.variables,
      // console logs intentionally excluded — ephemeral
    }),
  }),
);

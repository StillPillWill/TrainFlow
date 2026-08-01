import { create } from 'zustand';

let nodeCounter = 0;

const graphStore = create((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  selectedEdgeId: null,
  lastModified: null,

  addNode: (node) =>
    set((state) => ({
      nodes: [
        ...state.nodes,
        {
          id: node.id ?? `node-${++nodeCounter}`,
          type: node.type ?? 'default',
          position: node.position ?? { x: 0, y: 0 },
          data: node.data ?? {},
        },
      ],
      lastModified: Date.now(),
    })),

  removeNode: (nodeId) =>
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      edges: state.edges.filter(
        (e) => e.source !== nodeId && e.target !== nodeId
      ),
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
      lastModified: Date.now(),
    })),

  updateNode: (nodeId, data) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, ...data } } : n
      ),
      lastModified: Date.now(),
    })),

  setNodePosition: (nodeId, position) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId ? { ...n, position } : n
      ),
      lastModified: Date.now(),
    })),

  addEdge: (edge) =>
    set((state) => ({
      edges: [
        ...state.edges,
        {
          id: edge.id ?? `edge-${state.edges.length + 1}`,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle ?? null,
          targetHandle: edge.targetHandle ?? null,
          animated: edge.animated ?? false,
        },
      ],
      lastModified: Date.now(),
    })),

  removeEdge: (edgeId) =>
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== edgeId),
      selectedEdgeId:
        state.selectedEdgeId === edgeId ? null : state.selectedEdgeId,
      lastModified: Date.now(),
    })),

  selectNode: (nodeId) =>
    set({ selectedNodeId: nodeId, selectedEdgeId: null, lastModified: Date.now() }),

  selectEdge: (edgeId) =>
    set({ selectedEdgeId: edgeId, selectedNodeId: null, lastModified: Date.now() }),

  clearSelection: () =>
    set({ selectedNodeId: null, selectedEdgeId: null, lastModified: Date.now() }),

  resetGraph: () =>
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      selectedEdgeId: null,
      lastModified: Date.now(),
    }),
}));

export default graphStore;

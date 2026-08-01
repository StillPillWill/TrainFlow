/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef, useCallback } from 'react';
import LG from 'litegraph.js/build/litegraph.js';
import 'litegraph.js/css/litegraph.css';
// Vite CJS interop: default export is the CJS `exports` object.
// .LGraph / .LGraphCanvas live on exports directly;
// .registerNodeType / .createNode live on exports.LiteGraph (the namespace).
const LiteGraph: any = Object.assign({}, (LG as any).LiteGraph, LG);
import { setupKeyboardShortcuts } from './keyboardShortcuts';
import { getWireColorByType, TYPE_COLORS } from './wireHandler';
import { useAppStore } from '../../lib/state-store';
import graphStore from '../../stores/graphStore';
import ContextMenu from './ContextMenu';
import type { ContextMenuProps } from './ContextMenu';
import Minimap from './Minimap';
import NodeSearchMenu from '../NodeSearchMenu';
import { useWorkflowTabs } from '../../lib/workflow-tabs';

interface LiteGraphCanvasProps {
  onNodeSelect?: (nodeId: number | null) => void;
  onGraphChange?: (graphData: object) => void;
  onNodeAdd?: (nodeId: number) => void;
  onNodeRemove?: (nodeId: number) => void;
  onGraphReady?: (graph: any, canvas: any) => void;
  onDeleteSelected?: () => void;
  /** IDs of nodes currently being executed (for visual indicators) */
  executingNodeIds?: string[];
  /** Whether partial execution is in progress */
  isExecuting?: boolean;
  /** Callback when "Run This Node" is clicked */
  onRunThisNode?: (nodeId: string) => void;
  /** Callback when "Run From Here" is clicked */
  onRunFromHere?: (nodeId: string) => void;
  /** Callback to stop execution */
  onStopExecution?: () => void;
  /** Callback: Encapsulate selected nodes into a group node */
  onEncapsulate?: () => void;
  /** Callback: Decapsulate a group node back into individual nodes */
  onDecapsulate?: (nodeId: string) => void;
  className?: string;
}

export default function LiteGraphCanvas({
  onNodeSelect,
  onGraphChange,
  onNodeAdd,
  onNodeRemove,
  onGraphReady,
  onDeleteSelected,
  executingNodeIds = [],
  isExecuting = false,
  onRunThisNode,
  onRunFromHere,
  onStopExecution,
  onEncapsulate,
  onDecapsulate,
  className = '',
}: LiteGraphCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<any>(null);
  const lgCanvasRef = useRef<any>(null);
  const { activeTabId, saveCurrentGraph, tabs } = useWorkflowTabs();
  const prevTabIdRef = useRef<string | null>(null);

  // ── Encapsulation handlers ──
  const handleEncapsulate = useCallback(() => {
    const lg = lgCanvasRef.current;
    const graph = graphRef.current;
    if (!lg || !graph) return;

    const selectedNodes = lg.selected_nodes;
    if (!selectedNodes || Object.keys(selectedNodes).length < 2) return;

    const nodes = Object.values(selectedNodes) as any[];
    const nodeIds = new Set(nodes.map((n: any) => n.id));

    // Find external→internal connections (INPUT ports)
    const inputPorts: any[] = [];
    const outputPorts: any[] = [];
    const innerLinks: any[] = [];

    for (const link of graph.links) {
      if (!link) continue;
      const srcIn = nodeIds.has(link.origin_id);
      const tgtIn = nodeIds.has(link.target_id);
      if (!srcIn && tgtIn) {
        const tgtNode = nodes.find((n: any) => n.id === link.target_id) as any;
        const inputSlot = tgtNode?.inputs?.[link.target_slot];
        inputPorts.push({
          name: inputSlot?.name || `in_${inputPorts.length}`,
          type: inputSlot?.type || 'ANY',
          targetNodeId: link.target_id,
          targetSlot: link.target_slot,
        });
      } else if (srcIn && !tgtIn) {
        const srcNode = nodes.find((n: any) => n.id === link.origin_id) as any;
        const outputSlot = srcNode?.outputs?.[link.origin_slot];
        outputPorts.push({
          name: outputSlot?.name || `out_${outputPorts.length}`,
          type: outputSlot?.type || 'ANY',
          sourceNodeId: link.origin_id,
          sourceSlot: link.origin_slot,
        });
      } else if (srcIn && tgtIn) {
        innerLinks.push([link.origin_id, link.origin_slot, link.target_id, link.target_slot]);
      }
    }

    if (inputPorts.length === 0 && outputPorts.length === 0) return;

    // Create compound node
    const compound = LiteGraph.createNode('compound/group');
    if (!compound) return;
    compound.properties.group_name = `Group (${nodes.length} nodes)`;
    compound.properties.encapsulated_data = {
      innerNodes: nodes.map((n: any) => n.serialize()),
      innerLinks,
      inputPorts,
      outputPorts,
    };

    // Add input ports
    for (const port of inputPorts) {
      compound.addInput(port.name, port.type);
    }
    // Add output ports
    for (const port of outputPorts) {
      compound.addOutput(port.name, port.type);
    }

    // Position at centroid of selected nodes
    let cx = 0, cy = 0;
    for (const n of nodes as any[]) { cx += n.pos[0]; cy += n.pos[1]; }
    compound.pos = [cx / nodes.length, cy / nodes.length];

    graph.add(compound);

    // Remove original nodes and their inner links
    for (const n of nodes as any[]) {
      graph.remove(n);
    }

    lg.deselectAll();
    compound.selected = true;
    graph.setDirty(true, true);
  }, []);

  const handleDecapsulate = useCallback((nodeId: string) => {
    const graph = graphRef.current;
    if (!graph) return;

    const node = graph.getNodeById(nodeId);
    if (!node || !node.properties.encapsulated_data) return;

    const data = node.properties.encapsulated_data;
    const compoundPos = [...node.pos];
    graph.remove(node);

    // Re-add inner nodes at offset positions
    for (const serialized of data.innerNodes) {
      const innerNode = LiteGraph.createNode(serialized.type);
      if (innerNode) {
        innerNode.configure(serialized);
        innerNode.pos = [compoundPos[0] + (innerNode.pos?.[0] || 0) - compoundPos[0], compoundPos[1] + (innerNode.pos?.[1] || 0) - compoundPos[1]];
        graph.add(innerNode);
      }
    }

    graph.setDirty(true, true);
  }, []);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [rightClickedNodeId, setRightClickedNodeId] = useState<string | null>(null);
  const [rightClickedNodeName, setRightClickedNodeName] = useState<string | null>(null);

  // ── Search menu (opens on double-click) ──
  const [searchMenu, setSearchMenu] = useState<{ x: number; y: number } | null>(null);

  // Track executing nodes for glow rendering
  const executingNodesRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    executingNodesRef.current = new Set(executingNodeIds);
    // Force re-render to update glow effect
    if (lgCanvasRef.current) {
      lgCanvasRef.current.setDirty(true, true);
    }
  }, [executingNodeIds]);

  const emitGraphChange = useCallback(() => {
    if (onGraphChange && graphRef.current) {
      onGraphChange(graphRef.current.serialize());
    }
    // Save graph state to current tab
    if (graphRef.current && activeTabId) {
      saveCurrentGraph(graphRef.current.serialize());
    }
    // Bridge: sync LiteGraph state → Zustand stores
    if (graphRef.current) {
      try {
        const serialized = graphRef.current.serialize();
        const store = useAppStore.getState();

        // Map LiteGraph nodes → Zustand GraphNode[]
        // Properties now include widget values (widget callbacks write to this.properties)
        const nodes = (serialized.nodes || []).map((n: any) => ({
          id: String(n.id),
          type: n.type,
          position: n.pos as [number, number],
          properties: n.properties || {},
        }));
        store.setGraphNodes(nodes);

        // Map LiteGraph links → Zustand GraphEdge[]
        const linkMap = serialized.links || {};
        const edges = Object.entries(linkMap).map(([linkId, l]: [string, any]) => ({
          id: linkId,
          source_node: String(l[0]),
          source_slot: String(l[1]),
          target_node: String(l[2]),
          target_slot: String(l[3]),
        }));
        store.setGraphEdges(edges);

        // Also sync to graphStore (used by useGraphExecution for backend calls)
        // This ensures execution pipeline receives widget values from node properties
        const gsNodes = (serialized.nodes || []).map((n: any) => ({
          id: String(n.id),
          type: n.type,
          position: { x: n.pos?.[0] ?? 0, y: n.pos?.[1] ?? 0 },
          data: { ...(n.properties ?? {}) },
        }));
        const gsEdges = Object.entries(linkMap).map(([linkId, l]: [string, any]) => ({
          id: linkId,
          source: String(l[0]),
          target: String(l[2]),
          sourceHandle: String(l[1]),
          targetHandle: String(l[3]),
        }));
        graphStore.setState({ nodes: gsNodes, edges: gsEdges, lastModified: Date.now() });
      } catch (e) {
        console.warn('[LiteGraphCanvas] Bridge sync error:', e);
      }
    }
  }, [onGraphChange]);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const LGraphClass = (LiteGraph as any).LGraph;
    const LGraphCanvasClass = (LiteGraph as any).LGraphCanvas;

    const graph = new LGraphClass();
    const lgCanvas = new LGraphCanvasClass(canvasEl, graph, {
      autoresize: true,
      skip_render: false,
    });

    lgCanvas.clear_background = true;
    lgCanvas.clear_background_color = '#1a1a1e';
    lgCanvas.render_shadows = false;
    lgCanvas.render_connections_border = false;
    lgCanvas.always_render_background = true;

    const origDrawBackground = lgCanvas.onDrawBackground;
    lgCanvas.onDrawBackground = (ctx: CanvasRenderingContext2D) => {
      const w = canvasEl.width;
      const h = canvasEl.height;
      ctx.fillStyle = '#1a1a1e';
      ctx.fillRect(0, 0, w, h);

      // ComfyUI-style subtle grid lines
      const scale = lgCanvas.ds?.scale ?? 1;
      const offsetX = lgCanvas.ds?.offset?.[0] ?? 0;
      const offsetY = lgCanvas.ds?.offset?.[1] ?? 0;
      const step = 20 * scale;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const startX = offsetX % step;
      const startY = offsetY % step;
      for (let x = startX; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = startY; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      if (origDrawBackground) origDrawBackground.call(lgCanvas, ctx, lgCanvas.visible_area);
    };

    // Override wire rendering to use type-based colors (ComfyUI style)
    const origRenderLinkShape = lgCanvas.renderLinkShape;
    lgCanvas.renderLinkShape = (
      ctx: CanvasRenderingContext2D,
      link: any,
      ...rest: any[]
    ) => {
      // Determine wire color from the output node's type
      const nodes = (graph as any)._nodes;
      if (nodes && link && link.origin_id != null) {
        const originNode = nodes.find((n: any) => n.id === link.origin_id);
        if (originNode && originNode.type) {
          const color = getWireColorByType(originNode.type);
          ctx.save();
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          const result = origRenderLinkShape
            ? origRenderLinkShape.call(lgCanvas, ctx, link, ...rest)
            : undefined;
          ctx.restore();
          return result;
        }
      }
      return origRenderLinkShape
        ? origRenderLinkShape.call(lgCanvas, ctx, link, ...rest)
        : undefined;
    };

    // ── Glow effect for executing nodes ────────────────────────────────
    const origDrawNodeShape = lgCanvas.drawNodeShape;
    lgCanvas.drawNodeShape = (
      node: any,
      ctx: CanvasRenderingContext2D,
      ...rest: any[]
    ) => {
      const nodeId = String(node.id);
      const isExecutingNode = executingNodesRef.current.has(nodeId);

      if (isExecutingNode) {
        ctx.save();
        // Animated glow effect
        const time = Date.now() / 1000;
        const pulse = 0.5 + 0.5 * Math.sin(time * 3);
        const glowRadius = 8 + pulse * 6;
        const glowAlpha = 0.3 + pulse * 0.3;

        // Get node bounds for glow
        const nodeX = node.pos[0];
        const nodeY = node.pos[1];
        const nodeW = node.size ? node.size[0] : 140;
        const nodeH = node.size ? node.size[1] : 40;

        // Draw glow rectangle
        ctx.shadowColor = `rgba(74, 158, 255, ${glowAlpha})`;
        ctx.shadowBlur = glowRadius;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // Draw original shape with glow
        if (origDrawNodeShape) {
          origDrawNodeShape.call(lgCanvas, node, ctx, ...rest);
        }

        ctx.restore();

        // Draw a border highlight
        ctx.save();
        ctx.strokeStyle = `rgba(74, 158, 255, ${0.6 + pulse * 0.4})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(nodeX - 1, nodeY - 1, nodeW + 2, nodeH + 2);
        ctx.restore();

        // Request continuous re-render for animation
        lgCanvas.setDirty(true, true);
      } else {
        if (origDrawNodeShape) {
          origDrawNodeShape.call(lgCanvas, node, ctx, ...rest);
        }
      }
    };

    graph.onNodeAdded = (node: any) => {
      if (onNodeAdd) onNodeAdd(node.id);
      emitGraphChange();
    };
    graph.onNodeRemoved = (node: any) => {
      if (onNodeRemove) onNodeRemove(node.id);
      emitGraphChange();
    };

    // Sync links when connections change
    graph.onConnectionChange = () => {
      emitGraphChange();
    };

    lgCanvas.onNodeSelected = (node: any) => {
      if (onNodeSelect) onNodeSelect(node.id);
    };
    lgCanvas.onNodeDeselected = () => {
      if (onNodeSelect) onNodeSelect(null);
    };

    graph.start();
    graphRef.current = graph;
    lgCanvasRef.current = lgCanvas;
    // Expose canvas globally so AppLayout can access selected_nodes
    (window as any).__tf_lg_canvas = lgCanvas;
    setCanvasReady(true);
    if (onGraphReady) onGraphReady(graph, lgCanvas);

    // Setup keyboard shortcuts (Delete, Ctrl+C/V/A, Ctrl+S, Space)
    const cleanupShortcuts = setupKeyboardShortcuts(graph, lgCanvas);

    return () => {
      cleanupShortcuts();
      lgCanvas.onDrawBackground = null;
      lgCanvas.renderLinkShape = origRenderLinkShape;
      lgCanvas.drawNodeShape = origDrawNodeShape;
      lgCanvas.onNodeSelected = null;
      lgCanvas.onNodeDeselected = null;
      graph.onNodeAdded = undefined;
      graph.onNodeRemoved = undefined;
      graph.stop();
      lgCanvas.unbindEvents();
      lgCanvas.clear();
      if (graph.list_of_graphcanvas) {
        graph.list_of_graphcanvas = graph.list_of_graphcanvas.filter(
          (c: any) => c !== lgCanvas
        );
      }
      graphRef.current = null;
      (window as any).__tf_lg_canvas = null;
      lgCanvasRef.current = null;
      setCanvasReady(false);
    };
  }, [onNodeSelect, onNodeAdd, onNodeRemove, emitGraphChange]);

  // ── Drop handler: intercept palette drag-and-drop ──────────────────────
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const nodeType =
      e.dataTransfer.getData('application/x-comfy-node-type') ||
      e.dataTransfer.getData('text/plain');
    if (!nodeType || !graphRef.current || !lgCanvasRef.current) return;

    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Try createNode first, then fallback to graphnode/ prefix
    let node = (LiteGraph as any).createNode(nodeType);
    if (!node) {
      node = (LiteGraph as any).createNode('graphnode/' + nodeType);
    }
    if (!node) {
      console.warn(
        '[Canvas] Unknown node type:',
        nodeType,
        '- Available:',
        (LiteGraph as any).registered_node_types,
      );
      return;
    }

    // Position at drop location (accounting for canvas offset and scale)
    const lgCanvas = lgCanvasRef.current;
    const ds = lgCanvas.ds;
    node.pos = [
      (x - ds.offset[0]) / ds.scale,
      (y - ds.offset[1]) / ds.scale,
    ];

    graphRef.current.add(node);
    graphRef.current.setDirty(true, true);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    // Close search menu if open
    setSearchMenu(null);

    const lgCanvas = lgCanvasRef.current;
    const graph = graphRef.current;

    // Detect if right-clicked on a node
    let clickedNodeId: string | null = null;
    let clickedNodeName: string | null = null;

    if (lgCanvas && graph) {
      // LiteGraph stores current_node when hovering/clicking
      const current = lgCanvas.current_node || (lgCanvas.selected_nodes && Object.values(lgCanvas.selected_nodes)[0]);
      if (current) {
        clickedNodeId = String(current.id);
        clickedNodeName = current.title || current.type || `Node ${current.id}`;
      }
    }

    // Update selection state from canvas before opening menu
    if (lgCanvas) {
      const selected = lgCanvas.selected_nodes;
      setHasSelection(selected && Object.keys(selected).length > 0);
    }

    setRightClickedNodeId(clickedNodeId);
    setRightClickedNodeName(clickedNodeName);
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  // ── Double-click opens search menu ──
  const handleCanvasDoubleClick = useCallback((e: React.MouseEvent) => {
    // Don't open if double-clicked on a node
    const lgCanvas = lgCanvasRef.current;
    if (lgCanvas?.current_node) return;
    e.preventDefault();
    e.stopPropagation();
    setSearchMenu({ x: e.clientX, y: e.clientY });
  }, []);

  // Hook into LiteGraph's double-click detection
  useEffect(() => {
    const lgCanvas = lgCanvasRef.current;
    if (!lgCanvas) return;

    // Store original processMouseDown
    const origProcessMouseDown = lgCanvas.processMouseDown;

    lgCanvas.processMouseDown = function (e: MouseEvent) {
      // Check for double-click on empty canvas
      if (lgCanvas.pointer_is_double && !lgCanvas.current_node) {
        setSearchMenu({ x: e.clientX, y: e.clientY });
        return false; // consume the event
      }
      return origProcessMouseDown?.call(this, e);
    };

    return () => {
      lgCanvas.processMouseDown = origProcessMouseDown;
    };
  }, [canvasReady]);

  // ── Tab switch: load graph state when activeTabId changes ──
  useEffect(() => {
    if (!canvasReady) return;
    const g = graphRef.current;
    if (!g || typeof g.setDirty !== 'function') return;
    if (prevTabIdRef.current === activeTabId) return;
    prevTabIdRef.current = activeTabId;

    // Find the tab's saved graph data
    const activeTab = tabs.find(t => t.id === activeTabId);
    if (activeTab?.graphData) {
      g.configure(activeTab.graphData);
      g.setDirty(true, true);
    } else {
      // New empty tab — clear all nodes
      while (g._nodes && g._nodes.length > 0) {
        g.remove(g._nodes[0]);
      }
      g.setDirty(true, true);
    }
  }, [activeTabId, tabs, canvasReady]);

  const handleAddNode = useCallback((type: string, clientX: number, clientY: number) => {
    if (!graphRef.current || !lgCanvasRef.current) return;
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const lgCanvas = lgCanvasRef.current;
    const ds = lgCanvas.ds;
    const x = (clientX - rect.left - ds.offset[0]) / ds.scale;
    const y = (clientY - rect.top - ds.offset[1]) / ds.scale;

    const node = (LiteGraph as any).createNode(type);
    if (!node) {
      console.warn('[ContextMenu] Unknown node type:', type);
      return;
    }
    node.pos = [x, y];
    graphRef.current.add(node);
    graphRef.current.setDirty(true, true);
  }, []);

  const handleSearchSelect = useCallback((type: string) => {
    if (!searchMenu) return;
    handleAddNode(type, searchMenu.x, searchMenu.y);
    setSearchMenu(null);
  }, [searchMenu, handleAddNode]);

  return (
    <div
      className={`w-full h-full overflow-hidden ${className}`}
      style={{ background: '#1a1a1e' }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onContextMenu={handleContextMenu}
      onDoubleClick={handleCanvasDoubleClick}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} onDoubleClick={handleCanvasDoubleClick} onClick={() => setSearchMenu(null)} />
      {canvasReady && graphRef.current && lgCanvasRef.current && (
        <Minimap graph={graphRef.current} canvas={lgCanvasRef.current} />
      )}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => { setContextMenu(null); setRightClickedNodeId(null); }}
          onAddNode={handleAddNode}
          hasSelection={hasSelection}
          onDeleteSelected={onDeleteSelected}
          rightClickedNodeId={rightClickedNodeId}
          rightClickedNodeName={rightClickedNodeName}
          isExecuting={isExecuting}
          onRunThisNode={onRunThisNode}
          onRunFromHere={onRunFromHere}
          onStopExecution={onStopExecution}
          onEncapsulate={handleEncapsulate}
          onDecapsulate={handleDecapsulate}
        />
      )}
      {searchMenu && (
        <NodeSearchMenu
          x={searchMenu.x}
          y={searchMenu.y}
          onClose={() => setSearchMenu(null)}
          onSelect={handleSearchSelect}
        />
      )}
    </div>
  );
}

// Minimap.tsx — Bottom-right minimap overlay for LiteGraph canvas
// Renders all nodes as colored rectangles, shows viewport rectangle in blue
// Canvas: LiteGraph canvas for TrainFlow node editor
// Compiled by: Hermes Leaf Compiler v12

import { useEffect, useRef, useState } from 'react';
import type { LGraph, LGraphCanvas } from 'litegraph.js';

interface MinimapProps {
  graph: LGraph;
  canvas: LGraphCanvas;
}

export default function Minimap({ graph, canvas }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible || !canvasRef.current || !graph || !canvas) return;

    const minimapCanvas = canvasRef.current;
    const ctx = minimapCanvas.getContext('2d');
    if (!ctx) return;

    const W = 180;
    const H = 120;
    minimapCanvas.width = W;
    minimapCanvas.height = H;

    let timer: ReturnType<typeof setInterval>;
    let dirty = true;

    const render = () => {
      if (!dirty) return;
      dirty = false;

      ctx.fillStyle = '#1a1a1e';
      ctx.fillRect(0, 0, W, H);

      // Compute bounds of all nodes
      const nodes = (graph as any)._nodes;
      if (!nodes || nodes.length === 0) return;

      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      for (const node of nodes) {
        minX = Math.min(minX, node.pos[0]);
        minY = Math.min(minY, node.pos[1]);
        maxX = Math.max(maxX, node.pos[0] + (node.size?.[0] || 200));
        maxY = Math.max(maxY, node.pos[1] + (node.size?.[1] || 80));
      }

      const padding = 50;
      minX -= padding;
      minY -= padding;
      maxX += padding;
      maxY += padding;

      const rangeX = maxX - minX || 1;
      const rangeY = maxY - minY || 1;
      const scale = Math.min(W / rangeX, H / rangeY);

      // Draw nodes as small colored rectangles
      for (const node of nodes) {
        const x = (node.pos[0] - minX) * scale;
        const y = (node.pos[1] - minY) * scale;
        const w = (node.size?.[0] || 200) * scale;
        const h = (node.size?.[1] || 80) * scale;
        ctx.fillStyle = node.color || '#3a3a40';
        ctx.fillRect(x, y, Math.max(w, 3), Math.max(h, 2));
      }

      // Draw viewport rectangle in blue
      const ds = (canvas as any).ds;
      if (ds) {
        const viewX = (-ds.offset[0] / ds.scale - minX) * scale;
        const viewY = (-ds.offset[1] / ds.scale - minY) * scale;
        const viewW = ((canvas as any).canvas.width / ds.scale) * scale;
        const viewH = ((canvas as any).canvas.height / ds.scale) * scale;

        ctx.strokeStyle = '#4a9eff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(viewX, viewY, viewW, viewH);
      }
    };

    // Mark dirty on graph/canvas changes so we only redraw when needed
    const markDirty = () => { dirty = true; };
    // Chain with existing callbacks instead of overwriting
    const prevOnNodeAdded = graph.onNodeAdded;
    const prevOnNodeRemoved = graph.onNodeRemoved;
    const prevOnDrawBg = (canvas as any).on_draw_background;
    graph.onNodeAdded = (node: any) => { if (prevOnNodeAdded) prevOnNodeAdded(node); markDirty(); };
    graph.onNodeRemoved = (node: any) => { if (prevOnNodeRemoved) prevOnNodeRemoved(node); markDirty(); };
    (canvas as any).on_draw_background = (...args: any[]) => { if (prevOnDrawBg) prevOnDrawBg(...args); markDirty(); };

    // Throttled render: 100ms interval instead of rAF (saves CPU when idle)
    timer = setInterval(render, 100);
    render(); // initial draw
    return () => {
      clearInterval(timer);
      graph.onNodeAdded = prevOnNodeAdded;
      graph.onNodeRemoved = prevOnNodeRemoved;
      (canvas as any).on_draw_background = prevOnDrawBg;
    };
  }, [graph, canvas, visible]);

  return (
    <div
      className="absolute bottom-2 right-2 rounded overflow-hidden"
      style={{
        background: '#1a1a1e',
        border: '1px solid #3a3a40',
        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        zIndex: 10,
      }}
    >
      <div
        className="flex items-center justify-between px-2 py-0.5 cursor-pointer"
        style={{ background: '#222226', borderBottom: '1px solid #3a3a40' }}
        onClick={() => setVisible((v) => !v)}
      >
        <span
          style={{
            color: '#666',
            fontSize: 9,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          Mini-map
        </span>
        <svg
          width="8"
          height="8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#666"
          strokeWidth="2.5"
        >
          <polyline points={visible ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
        </svg>
      </div>
      {visible && (
        <canvas
          ref={canvasRef}
          style={{ width: 180, height: 120, display: 'block' }}
        />
      )}
    </div>
  );
}

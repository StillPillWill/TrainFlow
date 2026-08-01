// TrainFlowBaseNode — Base class for all TrainFlow nodes
// ComfyUI-style rounded cards with category-colored title bars
// Compiled by: Hermes Leaf Compiler v12

import { LGraphNode, LiteGraph } from 'litegraph.js';

// ComfyUI category color map
const CATEGORY_COLORS: Record<string, string> = {
  'Data': '#2a6496',
  'Model': '#962a64',
  'Training': '#642a96',
  'Evaluation': '#64962a',
  'Utility': '#3a3a40',
  // Legacy category names
  'data-prep': '#2a6496',
  'architectures': '#962a64',
  'training': '#642a96',
};

export default class TrainFlowBaseNode extends LGraphNode {
  static title = 'TrainFlow Node';
  static desc = 'Base training node';
  static category = 'Utility';

  node_id: string;
  status: 'idle' | 'running' | 'complete' | 'error';

  constructor() {
    super();
    this.node_id = String(LiteGraph.getTime());
    this.status = 'idle';

    // ComfyUI-style rounded appearance
    this.color = CATEGORY_COLORS[(this.constructor as any).category] ?? '#3a3a40';
    this.bgcolor = '#2a2a2e';
    this.boxcolor = '#3a3a40';
    (this as any).resize_to_title = true;
  }

  setStatus(status: string): void {
    this.status = status as 'idle' | 'running' | 'complete' | 'error';
    this.setDirtyCanvas(true, true);
  }

  onDrawForeground(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement): void {
    // Status halo — ComfyUI-style subtle rounded glow
    const w = this.size[0];
    const h = this.size[1];

    if (this.status === 'running') {
      const alpha = Math.sin(Date.now() / 300) * 0.3 + 0.5;
      ctx.save();
      ctx.strokeStyle = `rgba(74, 158, 255, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(74, 158, 255, 0.4)';
      ctx.shadowBlur = 8;
      this._roundRect(ctx, -2, -2, w + 4, h + 4, 10);
      ctx.stroke();
      ctx.restore();
    } else if (this.status === 'complete') {
      ctx.save();
      ctx.strokeStyle = 'rgba(81, 207, 102, 0.6)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(81, 207, 102, 0.3)';
      ctx.shadowBlur = 6;
      this._roundRect(ctx, -2, -2, w + 4, h + 4, 10);
      ctx.stroke();
      ctx.restore();
    } else if (this.status === 'error') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 107, 107, 0.7)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(255, 107, 107, 0.4)';
      ctx.shadowBlur = 8;
      this._roundRect(ctx, -2, -2, w + 4, h + 4, 10);
      ctx.stroke();
      ctx.restore();
    }
  }

  private _roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
}

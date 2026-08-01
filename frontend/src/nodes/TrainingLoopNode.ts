// TrainingLoopNode — LiteGraph node for training loop with live loss sparkline
// Category: Training (purple)
// Compiled by: Hermes Leaf Compiler v12

import { LGraphNode } from 'litegraph.js';
import TrainFlowBaseNode from './TrainFlowBaseNode';

export default class TrainingLoopNode extends TrainFlowBaseNode {
    static title = 'Training Loop';
    static desc = 'Run training loop with live metrics';
    static category = 'Training';

    private _lossHistory: number[] = [];

    constructor() {
        super();
        // Inputs: model, dataloader, optimizer, loss_function
        this.addInput('model', 'MODEL');
        this.addInput('dataloader', 'DATALOADER');
        this.addInput('optimizer', 'OPTIMIZER');
        this.addInput('loss_function', 'LOSS');

        // Epochs widget
        this.addWidget(
            'number',
            'epochs',
            10,
            (v: unknown) => {
                this.properties.epochs = v as number;
            },
            { min: 1, max: 10000, step: 1 }
        );

        // Output: metrics
        this.addOutput('metrics', 'METRICS');

        this.properties = { epochs: 10 };
    }

    onDrawForeground(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement): void {
        // Call parent for halo effects (running/complete/error status)
        super.onDrawForeground(ctx, _canvas);

        // Draw sparkline chart if we have loss history
        if (this._lossHistory.length < 2) return;

        const chartW = 80;
        const chartH = 30;
        const x0 = this.size[0] - chartW - 8;
        const y0 = this.size[1] - chartH - 8;

        ctx.save();

        // Chart background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.roundRect(x0 - 2, y0 - 2, chartW + 4, chartH + 4, 3);
        ctx.fill();

        // Compute min/max for scaling
        const data = this._lossHistory;
        const min = Math.min(...data);
        const max = Math.max(...data);
        const range = max - min || 1;

        // Draw line + fill
        ctx.beginPath();
        ctx.strokeStyle = '#51cf66';
        ctx.lineWidth = 1.5;

        const fillPath = new Path2D();

        for (let i = 0; i < data.length; i++) {
            const px = x0 + (i / (data.length - 1)) * chartW;
            const py = y0 + chartH - ((data[i] - min) / range) * chartH;

            if (i === 0) {
                ctx.moveTo(px, py);
                fillPath.moveTo(px, y0 + chartH);
                fillPath.lineTo(px, py);
            } else {
                ctx.lineTo(px, py);
                fillPath.lineTo(px, py);
            }
        }

        // Semi-transparent fill below the line
        fillPath.lineTo(x0 + chartW, y0 + chartH);
        fillPath.closePath();
        ctx.fillStyle = 'rgba(81, 207, 102, 0.15)';
        ctx.fill(fillPath);

        // Stroke the line on top
        ctx.stroke();

        ctx.restore();
    }

    onExecute(): void {
        this.setStatus('running');

        // Simulate training: push a loss value that decreases with noise
        const step = this._lossHistory.length;
        const baseLoss = 2.0 * Math.exp(-step * 0.1);
        const noise = (Math.random() - 0.5) * 0.3;
        this._lossHistory.push(Math.max(0.01, baseLoss + noise));

        this.setDirtyCanvas(true, true);

        // Output metrics object
        const epochs = Array.from({ length: this._lossHistory.length }, (_, i) => i + 1);
        this.setOutputData(0, {
            losses: [...this._lossHistory],
            epochs,
        });

        this.setStatus('complete');
    }

    onRemoved(): void {
        this._lossHistory = [];
    }
}

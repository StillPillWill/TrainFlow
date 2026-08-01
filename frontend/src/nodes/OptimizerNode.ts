// OptimizerNode — LiteGraph.js node for PyTorch optimizer configuration
// Category: Training (purple)
// Compiled by: Hermes Leaf Compiler v12

import { LiteGraph } from 'litegraph.js';
import TrainFlowBaseNode from './TrainFlowBaseNode';

export default class OptimizerNode extends TrainFlowBaseNode {
    static title = 'Optimizer';
    static desc = 'Configure PyTorch optimizer for training';
    static category = 'Training';

    constructor() {
        super();

        this.addInput('model', 'MODEL');

        this.addWidget(
            'combo',
            'optimizer_type',
            'AdamW',
            (v: unknown) => {
                this.properties.optimizer_type = v as string;
            },
            { values: ['Adam', 'SGD', 'AdamW', 'RMSprop', 'Adagrad'] }
        );

        this.addWidget(
            'number',
            'learning_rate',
            0.001,
            (v: unknown) => {
                this.properties.learning_rate = v as number;
            },
            { min: 0.00001, max: 1.0, step: 0.0001, precision: 5 }
        );

        this.addOutput('optimizer', 'OPTIMIZER');

        this.properties = {
            optimizer_type: 'AdamW',
            learning_rate: 0.001,
        };
    }

    onExecute(): void {
        try {
            this.setStatus('running');
            this.setOutputData(0, {
                type: this.properties.optimizer_type,
                lr: this.properties.learning_rate,
            });
            this.setStatus('complete');
        } catch (e) {
            this.setStatus('error');
            console.error('[OptimizerNode] Error:', e);
        }
    }
}

LiteGraph.registerNodeType('Training/Optimizer', OptimizerNode);

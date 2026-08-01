// PyTorchModuleNode — LiteGraph node for selecting and configuring a PyTorch model
// Category: Model (pink)
// Compiled by: Hermes Leaf Compiler v12

import { LGraphNode } from 'litegraph.js';
import TrainFlowBaseNode from './TrainFlowBaseNode';

export default class PyTorchModuleNode extends TrainFlowBaseNode {
  static title = 'PyTorch Module';
  static desc = 'Select and configure a PyTorch model architecture';
  static category = 'Model';

  constructor() {
    super();

    this.addWidget(
      'combo',
      'model_name',
      'MLP',
      (v: unknown) => {
        this.properties.model_name = v as string;
      },
      { values: ['MLP', 'CNN', 'ResNet', 'Transformer', 'LSTM', 'GRU', 'ViT'] }
    );

    this.addWidget(
      'number',
      'hidden_size',
      256,
      (v: unknown) => {
        this.properties.hidden_size = v as number;
      },
      { min: 16, max: 4096, step: 16 }
    );

    this.addWidget(
      'number',
      'num_layers',
      6,
      (v: unknown) => {
        this.properties.num_layers = v as number;
      },
      { min: 1, max: 100, step: 1 }
    );

    this.addOutput('model', 'MODEL');

    this.properties = { model_name: 'MLP', hidden_size: 256, num_layers: 6 };
  }

  onExecute() {
    this.setOutputData(0, this.properties.model_name);
  }
}

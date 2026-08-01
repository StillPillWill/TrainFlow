// LossFunctionNode — LiteGraph node for selecting a loss function
// Category: Training (purple)
// Compiled by: Hermes Leaf Compiler v12

import { LGraphNode } from 'litegraph.js';
import TrainFlowBaseNode from './TrainFlowBaseNode';

export default class LossFunctionNode extends TrainFlowBaseNode {
  static title = 'Loss Function';
  static desc = 'Select a PyTorch loss function';
  static category = 'Training';

  constructor() {
    super();

    this.addWidget(
      'combo',
      'loss_type',
      'cross_entropy',
      (v: unknown) => {
        this.properties.loss_type = v as string;
      },
      { values: ['cross_entropy', 'mse', 'l1', 'bce', 'huber', 'smooth_l1'] }
    );

    this.addOutput('loss', 'LOSS');

    this.properties = { loss_type: 'cross_entropy' };
  }

  onExecute() {
    this.status = 'running';
    // Loss function node outputs its configured type
    this.setOutputData(0, this.properties.loss_type);
    this.status = 'complete';
  }
}

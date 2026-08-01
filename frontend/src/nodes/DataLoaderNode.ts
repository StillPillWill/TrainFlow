// DataLoaderNode — Load dataset and create DataLoader
// Type Slots: Outputs: DATASET, DATALOADER
// Category: Data (blue)
// Compiled by: Hermes Leaf Compiler v12

import { LGraphNode } from 'litegraph.js';
import TrainFlowBaseNode from './TrainFlowBaseNode';

export default class DataLoaderNode extends TrainFlowBaseNode {
  static title = 'Data Loader';
  static desc = 'Load dataset and create DataLoader';
  static category = 'Data';

  constructor() {
    super();
    this.properties = { path: '', batch_size: 32, shuffle: true };

    this.addWidget('text', 'path', '', (v: unknown) => {
      this.properties.path = v as string;
    });
    this.addWidget('number', 'batch_size', 32, (v: unknown) => {
      this.properties.batch_size = v as number;
    }, { min: 1, max: 4096, step: 1 });
    this.addWidget('toggle', 'shuffle', true, (v: unknown) => {
      this.properties.shuffle = v as boolean;
    });

    this.addOutput('dataset', 'DATASET');
    this.addOutput('dataloader', 'DATALOADER');
  }

  onExecute() {
    this.setStatus('running');
    try {
      // Simulate brief processing
      this.setStatus('complete');
    } catch (e) {
      console.error('[DataLoaderNode] Error:', e);
      this.setStatus('error');
    }
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
// Local type declarations for litegraph.js (UMD module)
// The npm package is UMD, not ESM, so we declare what we actually use.

declare module 'litegraph.js/build/litegraph.js' {
  const LiteGraph: {
    LGraph: any;
    LGraphCanvas: any;
    LGraphNode: any;
    CANVAS_GRID_SIZE: number;
  };
  export default LiteGraph;
}

declare module 'litegraph.js/css/litegraph.css' {
  const css: string;
  export default css;
}

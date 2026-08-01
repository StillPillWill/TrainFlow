// Minimal type shim for litegraph.js
// The npm package's own types are unreachable on Windows (symlink in src/)
// This declaration covers the API surface used by TrainFlow nodes

declare module 'litegraph.js' {
  // Re-export LiteGraph namespace (default export)
  const LiteGraph: {
    VERSION: number;
    CANVAS_GRID_SIZE: number;
    registered_node_types: Record<string, any>;
    Nodes: Record<string, any>;
    registerNodeType(type: string, base: { new (): LGraphNode }): void;
    unregisterNodeType(type: string): void;
    createNode<T extends LGraphNode = LGraphNode>(type: string): T;
    getNodeType(type: string): any;
    LGraph: typeof LGraph;
    LGraphNode: typeof LGraphNode;
    LGraphCanvas: typeof LGraphCanvas;
    LLink: typeof LLink;
    DragAndScale: typeof DragAndScale;
    ContextMenu: typeof ContextMenu;
    BOX_SHAPE: 1;
    ROUND_SHAPE: 2;
    CIRCLE_SHAPE: 3;
    CARD_SHAPE: 4;
    ARROW_SHAPE: 5;
    SQUARE_SHAPE: 6;
    ALWAYS: 0;
    ON_EVENT: 1;
    NEVER: 2;
    ON_TRIGGER: 3;
    UP: number;
    DOWN: number;
    LEFT: number;
    RIGHT: number;
    CENTER: number;
    NORMAL_TITLE: number;
    NO_TITLE: number;
    TRANSPARENT_TITLE: number;
    AUTOHIDE_TITLE: number;
    [key: string]: any;
  };
  export default LiteGraph;
}

declare module 'litegraph.js/build/litegraph.js' {
  const LiteGraph: {
    VERSION: number;
    CANVAS_GRID_SIZE: number;
    registered_node_types: Record<string, any>;
    Nodes: Record<string, any>;
    registerNodeType(type: string, base: { new (): LGraphNode }): void;
    unregisterNodeType(type: string): void;
    createNode<T extends LGraphNode = LGraphNode>(type: string): T;
    getNodeType(type: string): any;
    LGraph: typeof LGraph;
    LGraphNode: typeof LGraphNode;
    LGraphCanvas: typeof LGraphCanvas;
    LLink: typeof LLink;
    DragAndScale: typeof DragAndScale;
    ContextMenu: typeof ContextMenu;
    BOX_SHAPE: 1;
    ROUND_SHAPE: 2;
    CIRCLE_SHAPE: 3;
    CARD_SHAPE: 4;
    ARROW_SHAPE: 5;
    SQUARE_SHAPE: 6;
    ALWAYS: 0;
    ON_EVENT: 1;
    NEVER: 2;
    ON_TRIGGER: 3;
    UP: number;
    DOWN: number;
    LEFT: number;
    RIGHT: number;
    CENTER: number;
    NORMAL_TITLE: number;
    NO_TITLE: number;
    TRANSPARENT_TITLE: number;
    AUTOHIDE_TITLE: number;
    [key: string]: any;
  };
  export default LiteGraph;
}

declare module 'litegraph.js' {
  export type Vector2 = [number, number];
  export type widgetTypes = 'number' | 'slider' | 'combo' | 'text' | 'toggle' | 'button';

  export class LGraphNode {
    static title: string;
    static type: null | string;
    id: number;
    title: string;
    type: null | string;
    size: Vector2;
    graph: null | LGraph;
    pos: Vector2;
    is_selected: boolean;
    inputs: Array<{ name: string; type: string; link: number | null; slot_index?: number }>;
    outputs: Array<{ name: string; type: string; links: number[] | null; slot_index?: number }>;
    properties: Record<string, any>;
    flags: Partial<{ collapsed: boolean }>;
    color: string;
    bgcolor: string;
    boxcolor: string;
    constructor(title?: string);
    addInput(name: string, type: string): void;
    addOutput(name: string, type: string): void;
    removeInput(slot: number): void;
    removeOutput(slot: number): void;
    addWidget(type: widgetTypes, name: string, value: any, callback?: (value: any) => void, options?: Record<string, any>): any;
    getWidgetById(name: string): any;
    setOutputData(slot: number, data: any): void;
    setOutputDataType(slot: number, type: string): void;
    getInputData(slot: number, force_update?: boolean): any;
    getInputInfo(slot: number): any;
    getOutputInfo(slot: number): any;
    findInputSlot(type: string): number;
    findOutputSlot(type: string): number;
    isInputConnected(slot: number): boolean;
    isOutputConnected(slot: number): boolean;
    setDirtyCanvas(fg: boolean, bg: boolean): void;
    setProperty(name: string, value: any): void;
    getTitle(): string;
    serialize(): any;
    configure(info: any): void;
    clone(): this;
    onExecute?(): void;
    onDrawForeground?(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void;
    onRemoved?(): void;
  }

  export class LGraph {
    static STATUS_STOPPED: 1;
    static STATUS_RUNNING: 2;
    constructor(o?: object);
    last_node_id: number;
    last_link_id: number;
    links: Record<number, LLink>;
    list_of_graphcanvas: LGraphCanvas[];
    status: 1 | 2;
    onNodeAdded?: (node: LGraphNode) => void;
    onNodeRemoved?: (node: LGraphNode) => void;
    start(interval?: number): void;
    stop(): void;
    runStep(num?: number, do_not_catch_errors?: boolean): void;
    add(node: LGraphNode, skip_compute_order?: boolean): void;
    remove(node: LGraphNode): void;
    getNodeById(id: number): LGraphNode | undefined;
    findNodesByType(type: string): LGraphNode[];
    serialize(): object;
    configure(data: object, keep_old?: boolean): boolean | undefined;
    clear(): void;
    setDirtyCanvas(fg: boolean, bg: boolean): void;
    sendEventToAllNodes(eventName: string, params: any[], mode?: any): void;
  }

  export class LGraphCanvas {
    constructor(canvas: HTMLCanvasElement, graph: LGraph, options?: object);
    graph: LGraph;
    canvas: HTMLCanvasElement;
    ds: { scale: number; offset: Vector2 };
    visible_area: Float32Array;
    clear_background: boolean;
    clear_background_color: string;
    render_shadows: boolean;
    render_connections_border: boolean;
    render_curved_connections: boolean;
    render_connection_arrows: boolean;
    connections_width: number;
    always_render_background: boolean;
    background_image: string | null;
    onDrawBackground: ((ctx: CanvasRenderingContext2D, visible_area?: Float32Array) => void) | null;
    onNodeSelected: ((node: LGraphNode) => void) | null;
    onNodeDeselected: (() => void) | null;
    resize(): void;
    draw(): void;
    clear(): void;
    unbindEvents(): void;
  }

  export class LLink {
    id: number;
    type: string;
    origin_id: number;
    origin_slot: number;
    target_id: number;
    target_slot: number;
    constructor(id: number, type: string, origin_id: number, origin_slot: number, target_id: number, target_slot: number);
  }

  export class DragAndScale { scale: number; offset: Vector2; }
  export class ContextMenu { constructor(options: any[]); }

  export const LiteGraph: {
    VERSION: number;
    CANVAS_GRID_SIZE: number;
    registered_node_types: Record<string, any>;
    Nodes: Record<string, any>;
    registerNodeType(type: string, base: { new (): LGraphNode }): void;
    unregisterNodeType(type: string): void;
    createNode<T extends LGraphNode = LGraphNode>(type: string): T;
    getNodeType(type: string): any;
    LGraph: typeof LGraph;
    LGraphNode: typeof LGraphNode;
    LGraphCanvas: typeof LGraphCanvas;
    LLink: typeof LLink;
    DragAndScale: typeof DragAndScale;
    ContextMenu: typeof ContextMenu;
    BOX_SHAPE: 1;
    ROUND_SHAPE: 2;
    CIRCLE_SHAPE: 3;
    CARD_SHAPE: 4;
    ARROW_SHAPE: 5;
    SQUARE_SHAPE: 6;
    ALWAYS: 0;
    ON_EVENT: 1;
    NEVER: 2;
    ON_TRIGGER: 3;
    UP: number;
    DOWN: number;
    LEFT: number;
    RIGHT: number;
    CENTER: number;
    NORMAL_TITLE: number;
    NO_TITLE: number;
    TRANSPARENT_TITLE: number;
    AUTOHIDE_TITLE: number;
    [key: string]: any;
  };

  export default LiteGraph;
}

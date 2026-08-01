# TrainFlow — Technical Implementation Specification

A Web-Based Visual Node Engine for AI Model Training and Agent Swarm Collaboration

---

## 1. Architectural Vision & Core Paradigm

TrainFlow is a web-based visual node platform designed specifically for training, fine-tuning, and evaluating machine learning models. While standard visual graph tools (like ComfyUI) focus on single-pass inference (Directed Acyclic Graphs), TrainFlow accommodates iterative state loops, persistent GPU memory state, real-time metric streaming, and autonomous AI agent manipulation.

### Key System Objectives

- **Web-Based Visual Canvas**: A browser frontend supporting node creation, link dragging, real-time widget rendering (loss plots, tensor inspects), and graph persistence.
- **Jupyter (IPyKernel) Backbone**: A persistent in-memory execution context where PyTorch models, CUDA memory, optimizers, and dataloaders remain allocated across run steps.
- **ComfyUI Architectural Compatibility**: Adapting ComfyUI's node declaration paradigm (INPUT_TYPES, RETURN_TYPES, FUNCTION) so LLMs and human developers can reuse familiar paradigms.
- **First-Class Agent Swarm Protocol**: Native REST, WebSocket, and Model Context Protocol (MCP) endpoints that enable coding agents to inspect state, generate nodes on the fly, validate connection graphs, and self-heal crashes.

---

## 2. Web Application & System Architecture

Three distinct layers connected via high-throughput bidirectional messaging protocols:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          WEB FRONTEND (Browser)                             │
│  - Canvas Engine (React Flow / HTML5 Canvas / WebGL)                        │
│  - Node Library, Property Panel, Embedded Loss Charts                       │
│  - Real-Time Websocket Client (State Sync, Telemetry Stream)                │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ WebSocket / REST API
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                        BACKEND SERVER (FastAPI Engine)                      │
│  - Graph Compiler (JSON AST Engine)                                         │
│  - Agent Swarm Control Surface (MCP / OpenAPI endpoints)                    │
│  - Dynamic Node Registry & File System Watcher                              │
│  - IPyKernel Process Manager                                                │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ ZeroMQ (ZMQ Channels: Shell, IOPub)
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                     RUNTIME KERNEL (Jupyter IPyKernel)                      │
│  - Persistent Memory Space (CUDA VRAM, Models, DataLoaders)                 │
│  - Step-by-Step Training Loops & Callbacks                                  │
│  - Execution Exception Interceptor & Stack Diagnostics                      │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Stack Components

- **Frontend**: React + React Flow, Tailwind CSS, Chart.js / Lightweight-Charts for node-embedded telemetry, Socket.IO / WebSocket.
- **Backend**: Python (FastAPI), jupyter_client (for ZMQ communication with ipykernel), Watchdog (for dynamic hot-reloading of python node definitions).
- **Execution Backbone**: Managed ipykernel process running PyTorch, Hugging Face Transformers, Accelerate, or FlashAttention in a dedicated environment.

---

## 3. ComfyUI Adaptation & The "Connection Problem"

In inference engines, connections represent static value passes. In training, nodes must exchange in-memory object references, iterative step generators, and asynchronous metric streams.

### 3.1 Node Definition Syntax

TrainFlow preserves ComfyUI's class structure to maintain compatibility with existing LLM training distributions and coding patterns.

**Node Declaration Requirements:**

- `INPUT_TYPES`: Class method returning required, optional, and dynamic input slot specifications with type constraints.
- `RETURN_TYPES`: Tuple of output data/reference types.
- `RETURN_NAMES`: Human/Agent readable labels for output pins.
- `FUNCTION`: The string name of the internal method called during graph traversal.
- `CATEGORY`: Path-like grouping string for the web UI node library (e.g., "Data Prep/Loaders", "Training/Loops").

### 3.2 Connection Pin Typings & Behavior

Four distinct connection pin types:

**Memory Reference Links (Solid Pins):**
- Behavior: Passes pointers to live in-memory objects held in the Jupyter kernel (e.g., nn.Module, torch.optim.Optimizer, Dataset).
- Execution: Evaluated once during context initialization or graph build.

**Iteration / Generator Links (Dashed Pins):**
- Behavior: Represents an iterable batch/epoch stream (e.g., DataLoader yield).
- Execution: Controls loop lifecycle; downstream nodes execute repeatedly per iteration yielded by the upstream generator node.

**Telemetry & Metric Links (Dotted Pins):**
- Behavior: Asynchronous event pipes.
- Execution: Non-blocking channels that push loss values, gradient norms, and VRAM consumption directly from the PyTorch training loop to the Web UI canvas and Agent monitoring channels without stalling GPU synchronization.

**Control Flow / Trigger Links (Arrow Pins):**
- Behavior: Enforces execution sequence order without passing data payload (e.g., "Run Validation Node only after Checkpoint Node completes").

### 3.3 Dynamic Connection Validation System

Before graph execution, TrainFlow validates connections across three verification dimensions:

- **Base Type Verification**: Ensures output pin type matches input pin target type.
- **Tensor Dimension Compatibility**: Performs static shape checking when tensor specs are declared (e.g., matching batch sizes or hidden dimensions: [B, S, D]).
- **State Lifecycle Order**: Verifies that prerequisite states (like model.compile() or optimizer.step()) occur in valid logical order.

---

## 4. Jupyter Engine & Graph Compiler Mechanics

### 4.1 Memory Registry & Context Caching

- The Jupyter Kernel hosts a global system namespace (`_TRAINFLOW_CACHE`).
- When a node executes, its returned objects are assigned a deterministic global handle: `_TRAINFLOW_CACHE["node_id"]["slot_index"]`.
- When node properties change in the UI, only downstream dirty nodes re-evaluate. Weights and loaded datasets remain cached in GPU VRAM, eliminating reloading overhead between iterations.

### 4.2 Dual Execution Engines

**Interactive Canvas Execution Mode:**
- Translates visual nodes into executable Python AST blocks sent directly via ZeroMQ to the active ipykernel.
- Enables interactive pause, resume, learning rate tweaks, and layer inspection during live training loops.

**Headless Code Export Mode:**
- Compiles the visual workflow JSON into clean, unrolled, production-ready PyTorch / Hugging Face scripts (train.py or .ipynb).
- Strips UI telemetry wrappers and replaces them with standard logging (e.g., WandB, TensorBoard) for submission to remote GPU clusters or SLURM jobs.

---

## 5. Agent Swarm Interface & Machine Protocol

### 5.1 Machine Protocol Schema & Endpoints

| Endpoint | Protocol | Purpose |
|----------|----------|---------|
| `/agent/v1/schema` | GET (REST) | Dumps structural JSON of all available nodes, input constraints, output types, and documentation. |
| `/agent/v1/node/synthesize` | POST (REST) | Injects a new Python node class into the dynamic node directory, hot-reloading it instantly. |
| `/agent/v1/graph/validate` | POST (REST) | Runs topological, type-checking, and memory allocation dry-runs on a workflow JSON. |
| `/agent/v1/graph/execute` | POST (REST) | Submits a workflow JSON to the Jupyter execution queue. |
| `/agent/v1/kernel/state` | GET (REST) | Queries current VRAM allocations, initialized variables, step counts, and active nodes. |
| `/agent/v1/events` | WebSocket | Real-time event pipe delivering metric streams, kernel state transitions, and exception stack traces. |

### 5.2 Dynamic Node Synthesis & Hot-Reload Engine

Agents can invent new layer types, loss functions, or data transforms on the fly:

1. Agent generates a new Python file compliant with the TrainFlow node specification.
2. File is written to `/nodes/custom/agent_generated_node.py`.
3. Backend file watcher detects the new file, parses `INPUT_TYPES` / `RETURN_TYPES`, updates the node schema, and pushes an `AGENT_NODE_ADDED` WebSocket notification to the frontend.
4. The new node becomes instantly placeable in the visual canvas without dropping kernel state or restarting the server.

### 5.3 Self-Healing Diagnostic Engine

Training jobs frequently crash due to shape mismatches, CUDA Out-Of-Memory errors, or NaN loss spikes. TrainFlow transforms runtime crashes into automated repair tasks for agents:

- **Kernel Exception Intercept**: An excepthook inside ipykernel catches execution errors during a training step.
- **Context Enrichment**: TrainFlow attaches rich state metadata to the failure event (ID and Type of the failing node, Incoming tensor shapes/dtypes/range stats, GPU VRAM allocation state at time of crash).
- **Structured Agent Payload Broadcast**: JSON payload with `status`, `error_type`, `node_id`, `message`, `node_inputs`, and `suggested_fix`.
- **Agent Auto-Repair Loop**: The agent receives this payload over WebSocket, generates a patch graph, updates the missing/incorrect node connections, and resumes execution from the latest preserved memory checkpoint.

---

## 6. Frontend Web User Interface Specifications

### UI Layout

- **Left Panel**: Node Palette with search, categorized into Data Prep, Architectures, Optimizers, Loops, Logging, Agent Custom.
- **Center Panel**: Interactive Canvas with node graph visualization.
- **Right Panel**: Live Monitors showing Loss Plot, GPU Memory usage, Active Step counter.

### Key UI Features

- **Interactive Canvas Engine**: High-performance graph canvas supporting infinite canvas panning, node dragging, multi-select, and custom wire routing.
- **Node-Embedded Widgets**:
  - Real-time Charting: Mini line charts rendered inside loss/metric nodes displaying live step updates.
  - Tensor Inspectors: Hover over output pins to view live tensor shape, memory footprint, and sample slice values directly from the active kernel.
  - Inline Code Viewers: Double-click any node to reveal its underlying Python class definition with syntax highlighting.
- **Kernel Execution Ring / Visual Halo**: Active loop nodes exhibit glowing visual highlights during execution phases.
- **Agent Action Log Drawer**: Collapsible sidebar showing real-time agent operations.

---

## 7. Workflow Persistence & Serialization

Workflows are stored as human-readable, machine-parsable JSON files, facilitating git version control and seamless agent modification.

### Workflow Schema Structure

```json
{
  "trainflow_version": "1.0.0",
  "metadata": {
    "title": "LLM Fine-Tuning Workflow",
    "author": "Agent-Swarm-Beta",
    "created_at": "2026-07-29T19:00:00Z"
  },
  "nodes": [
    {
      "id": "node_model_01",
      "type": "HuggingFaceModelNode",
      "position": [200, 150],
      "properties": {
        "model_name": "meta-llama/Llama-3-8B",
        "load_in_4bit": true
      }
    }
  ],
  "links": [
    {
      "id": "link_01",
      "source_node": "node_model_01",
      "source_slot": "model_ref",
      "target_node": "node_trainer_01",
      "target_slot": "model"
    }
  ]
}
```

---

## 8. Implementation Roadmap

### Phase 1: Engine Foundation & IPyKernel Bridge
- Establish FastAPI server and jupyter_client ZeroMQ communication channels.
- Implement the global `_TRAINFLOW_CACHE` memory registry inside ipykernel.
- Build basic Graph Compiler (converting JSON nodes to AST execution code).

### Phase 2: ComfyUI Node Specification & Parser
- Build the core node registry parsing standard ComfyUI `INPUT_TYPES` / `RETURN_TYPES` signatures.
- Implement dynamic connection type validator for reference, generator, and metric pins.
- Create core standard library nodes (DataLoader, PyTorch Module Wrapper, AdamW, Loss Functions, Basic Loop).

### Phase 3: Web UI Canvas & Real-Time Telemetry
- Develop the web-based canvas (React Flow / Canvas engine).
- Implement WebSocket server for bidirectional telemetry streaming (Loss, VRAM stats, progress).
- Build node-embedded charting components and live execution halo indicators.

### Phase 4: Agent Swarm API & Dynamic Hot-Reload
- Expose `/agent/v1` REST, WebSocket, and MCP endpoints.
- Implement file system watcher for dynamic node injection (`/nodes/custom/`) without kernel downtime.
- Add dry-run graph validation endpoints for pre-execution verification.

### Phase 5: Self-Healing Loop & Advanced Features
- Implement ipykernel exception hooks for structural error capturing.
- Build automated error payload packager and broadcast system for agent auto-repair.
- Add one-click "Export to train.py / PyTorch Lightning" code synthesis engine.

---

## 9. Standard Node Library

### DataLoaderNode (Data Prep/Loaders)
- Loads datasets and creates PyTorch DataLoaders
- Inputs: path (STRING), batch_size (INT), shuffle (BOOL)
- Outputs: dataset (DATASET), dataloader (DATALOADER)

### PyTorchModuleNode (Architectures)
- Wraps PyTorch nn.Module for use in the graph
- Inputs: model_name (STRING), hidden_size (INT), num_layers (INT)
- Outputs: model (MODEL)

### OptimizerNode (Training/Optimizers)
- Configures PyTorch optimizers (Adam, SGD, AdamW)
- Inputs: model (MODEL), optimizer_type (STRING), learning_rate (FLOAT)
- Outputs: optimizer (OPTIMIZER)

### LossFunctionNode (Training/Loss)
- Applies loss functions (CrossEntropy, MSE, etc.)
- Inputs: predictions (TENSOR), targets (TENSOR), loss_type (STRING)
- Outputs: loss (TENSOR)

### TrainingLoopNode (Training/Loops)
- Executes the training loop with epoch/batch iteration
- Inputs: model (MODEL), dataloader (DATALOADER), optimizer (OPTIMIZER), loss_function (LOSS), epochs (INT)
- Outputs: metrics (METRICS), trained_model (MODEL)

# TrainFlow

A web-based visual node engine for AI model training and agent swarm collaboration.

## Features

- **Visual Node Editor** — Drag-and-drop workflow builder with LiteGraph canvas
- **Persistent Kernel** — PyTorch models, optimizers, and data loaders persist across executions
- **ComfyUI-Compatible Nodes** — Standard INPUT_TYPES/RETURN_TYPES/FUNCTION pattern
- **Agent Swarm API** — REST, WebSocket, and MCP endpoints for AI agent collaboration
- **Workflow Tabs** — Multiple workflows open simultaneously
- **Node Encapsulation** — Group nodes into reusable compound nodes
- **Double-Click Search** — Quick node search on canvas
- **Toast Notifications** — Real-time execution feedback

## Quick Start

```bash
# Backend
cd backend
python -m venv .venv
.venv/Scripts/activate
pip install -r requirements.txt
python -m uvicorn trainflow.main:app --host 0.0.0.0 --port 8420

# Frontend
cd frontend
npm install
npm run dev
```

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Health check |
| `/api/nodes` | GET | List registered nodes |
| `/agent/v1/schema` | GET | Node schema for agents |
| `/agent/v1/graph/execute` | POST | Execute a workflow graph |
| `/agent/v1/graph/validate` | POST | Validate a workflow graph |
| `/agent/v1/graph/execute-partial` | POST | Partial execution (upstream/downstream) |
| `/agent/v1/kernel/state` | GET | Kernel state and metrics |
| `/agent/v1/node/synthesize` | POST | Create custom nodes via AI |
| `/ws` | WebSocket | Real-time events |

## Tech Stack

- **Frontend**: React + TypeScript + LiteGraph.js + Tailwind CSS
- **Backend**: Python + FastAPI + PyTorch
- **Execution**: Persistent Python subprocess with base64-encoded code injection

## License

MIT

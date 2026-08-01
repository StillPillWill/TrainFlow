"""TrainFlow API - FastAPI application factory."""
from fastapi import FastAPI
from trainflow.api.routes import router as api_router
from trainflow.api.agent import router as agent_router
from trainflow.api.websocket import websocket_endpoint
from trainflow.nodes.registry import NodeRegistry
from pathlib import Path


def create_app() -> FastAPI:
    app = FastAPI(title="TrainFlow", version="0.1.0")

    # Scan for nodes on startup
    nodes_dir = Path(__file__).parent.parent / "nodes"
    NodeRegistry.scan_directory(nodes_dir)

    @app.get("/health")
    async def health():
        return {"status": "ok", "version": "0.1.0"}

    app.include_router(api_router)
    app.include_router(agent_router)
    app.websocket("/ws")(websocket_endpoint)
    return app

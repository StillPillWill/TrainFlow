"""TrainFlow FastAPI application entry point."""
from contextlib import asynccontextmanager
import logging
import sys

# Configure logging before anything else
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    stream=sys.stderr,
)
logger = logging.getLogger("trainflow")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.staticfiles import StaticFiles

from trainflow.config import Settings
from trainflow.kernel.manager import KernelManager
from trainflow.api.routes import router as api_router
from trainflow.api.agent import router as agent_router
from trainflow.nodes.registry import NodeRegistry
from pathlib import Path

settings = Settings()
kernel_manager = KernelManager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize and shut down the kernel manager."""
    logger.info("Starting kernel manager...")
    started = kernel_manager.start()
    logger.info("Kernel manager start() returned: %s, is_alive: %s", started, kernel_manager.is_alive())
    if not kernel_manager.is_alive():
        logger.warning("Kernel failed to start, will retry on first execution")
    yield
    kernel_manager.shutdown()


def create_app() -> FastAPI:
    """Create and configure the TrainFlow FastAPI application."""
    app = FastAPI(title="TrainFlow", version="0.1.0", lifespan=lifespan)

    # CORS middleware for Vite dev server and local access
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://localhost:8420",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    async def health():
        return {"status": "ok", "version": "0.1.0"}

    # Scan for nodes on startup
    nodes_dir = Path(__file__).parent / "nodes"
    NodeRegistry.scan_directory(nodes_dir)

    # Include API routers
    app.include_router(api_router)
    app.include_router(agent_router)

    # Mount static files for production frontend builds
    import os
    frontend_dist = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist")
    if os.path.isdir(frontend_dist):
        app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="static")

    return app

app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8420)

"""REST API router for TrainFlow — all /api endpoints."""
from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["api"])


@router.get("/nodes")
async def list_nodes():
    """Return all registered nodes."""
    try:
        from trainflow.kernel import get_registered_nodes
        nodes_dict = get_registered_nodes()
        return [
            {"name": name, "category": schema.get("category", ""), "inputs": schema.get("inputs", {}), "outputs": schema.get("outputs", {})}
            for name, schema in nodes_dict.items()
        ]
    except Exception:
        # Fallback to old registry
        try:
            from trainflow.nodes.registry import NodeRegistry
            return [
                {"name": name, "category": schema.get("category", ""), "inputs": schema.get("inputs", {}), "outputs": schema.get("outputs", {})}
                for name, schema in NodeRegistry.NODES.items()
            ]
        except Exception:
            return []


@router.post("/graph/validate")
async def validate_graph(graph: dict):
    """Validate a workflow graph."""
    try:
        from trainflow.kernel import validate_workflow
        await validate_workflow(graph)
        return {"valid": True, "errors": []}
    except ValueError as e:
        return {"valid": False, "errors": [str(e)]}
    except Exception as e:
        return {"valid": False, "errors": [str(e)]}


@router.get("/kernel/state")
async def kernel_state():
    """Return current kernel state."""
    try:
        from trainflow.kernel import get_kernel_state
        state = await get_kernel_state()
        return state
    except Exception:
        return {"vram_used_mb": 0.0, "vram_total_mb": 8192.0, "variables": {}, "step_count": 0, "status": "idle"}

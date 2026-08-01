"""Agent v1 API router — REST endpoints under /agent/v1.

Provides real graph execution, validation, and node management.
"""
from fastapi import APIRouter, HTTPException
import uuid
import logging

from .agent_models import (
    SchemaResponse, NodeSchema,
    NodeSynthesizeRequest, NodeSynthesizeResponse,
    GraphValidateRequest, GraphValidateResponse,
    GraphExecuteRequest, GraphExecuteResponse,
    KernelStateResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/agent/v1", tags=["agent"])


@router.get("/schema", response_model=SchemaResponse)
async def get_schema():
    """Return all registered node schemas."""
    try:
        from trainflow.kernel import get_registered_nodes
        nodes_dict = get_registered_nodes()
        nodes = [
            NodeSchema(
                name=name,
                description=f"{info.get('category', '')} — inputs: {list(info.get('inputs', {}).keys())}",
                input_schema=info.get("inputs", {}),
                output_schema={"outputs": info.get("outputs", [])},
            )
            for name, info in nodes_dict.items()
        ]
        return SchemaResponse(nodes=nodes)
    except Exception as e:
        logger.error("Failed to get schema: %s", e)
        return SchemaResponse(nodes=[])


@router.post("/node/synthesize", response_model=NodeSynthesizeResponse)
async def synthesize_node(request: NodeSynthesizeRequest):
    """Create a custom node: write .py file to nodes/custom/ and hot-reload registry."""
    from pathlib import Path

    # Create custom nodes directory
    nodes_dir = Path(__file__).parent.parent / "nodes" / "custom"
    nodes_dir.mkdir(exist_ok=True)

    # Sanitize node name for filename — prevent path traversal
    import re
    safe_name = re.sub(r'[^a-zA-Z0-9_]', '_', request.name)[:128]
    if not safe_name:
        raise HTTPException(status_code=400, detail="Invalid node name")
    py_file = nodes_dir / f"{safe_name}.py"
    # Verify the resolved path stays within the custom directory
    if py_file.resolve().parent != nodes_dir.resolve():
        raise HTTPException(status_code=400, detail="Invalid node name")

    # Generate the Python source code
    code = request.code
    if not code.strip():
        # Generate boilerplate from schema
        inputs_str = ", ".join(f'"{k}": "{v}"' for k, v in request.input_schema.items()) if request.input_schema else ""
        outputs_str = ", ".join(f'"{v}"' for v in request.output_schema.values()) if request.output_schema else ""
        output_names_str = ", ".join(f'"{k}"' for k in request.output_schema.keys()) if request.output_schema else ""

        code = f'''"""Custom node: {request.name}"""
from trainflow.nodes.base import TrainFlowNode


class {safe_name}(TrainFlowNode):
    NODE_NAME = "{request.name}"
    CATEGORY = "Custom"
    INPUT_TYPES = {{{inputs_str}}}
    RETURN_TYPES = ({outputs_str},)
    RETURN_NAMES = ({output_names_str},)
    FUNCTION = "run"

    def __init__(self):
        super().__init__()
{"".join(f"        self.{k} = {repr(v)}" + chr(10) for k, v in (request.input_schema or {}).items())}

    def run(self, **kwargs):
        """Execute the node logic."""
        # TODO: Implement node logic
        return {tuple(f"kwargs.get('{k}')" for k in request.output_schema.keys()) if request.output_schema else "()"}
'''

    # Write the .py file
    py_file.write_text(code, encoding="utf-8")

    # Hot-reload: re-scan the node directory
    try:
        from trainflow.kernel import _scan_nodes
        _scan_nodes()
    except Exception as e:
        logger.warning("Failed to hot-reload nodes: %s", e)

    return NodeSynthesizeResponse(status="ok", node_name=request.name)


@router.post("/graph/validate", response_model=GraphValidateResponse)
async def validate_graph(request: GraphValidateRequest):
    """Validate a workflow graph for type correctness and connectivity."""
    errors = []
    warnings = []

    graph = request.graph
    nodes = graph.get("nodes", [])
    edges = graph.get("edges", []) or []

    # Also accept LiteGraph links format
    links = graph.get("links", {})
    if links and isinstance(links, dict):
        for link_id, link_data in links.items():
            if isinstance(link_data, (list, tuple)) and len(link_data) >= 4:
                edges.append({
                    "source": str(link_data[0]),
                    "target": str(link_data[2]),
                })

    node_ids = {str(n.get("id")) for n in nodes}

    # Check for duplicate node IDs
    if len(node_ids) != len(nodes):
        errors.append("Duplicate node IDs found")

    # Check each node
    for node in nodes:
        ntype = node.get("type", "")
        nid = str(node.get("id", ""))

        # Check node type exists
        short_type = ntype.split("/")[-1] if "/" in ntype else ntype
        try:
            from trainflow.kernel import get_registered_nodes
            registered = get_registered_nodes()
            if short_type not in registered and ntype not in registered:
                warnings.append(f"Node type '{ntype}' not in standard registry (may be custom)")
        except Exception:
            pass

        # Check node has required inputs
        if not nid:
            errors.append(f"Node '{ntype}' has no ID")

    # Check edges
    for edge in edges:
        src = str(edge.get("source") or edge.get("source_node", ""))
        tgt = str(edge.get("target") or edge.get("target_node", ""))
        if src and src not in node_ids:
            errors.append(f"Edge source not found: {src}")
        if tgt and tgt not in node_ids:
            errors.append(f"Edge target not found: {tgt}")

    if errors:
        return GraphValidateResponse(valid=False, errors=errors, warnings=warnings)
    return GraphValidateResponse(valid=True, errors=[], warnings=warnings)


@router.post("/graph/execute", response_model=GraphExecuteResponse)
async def execute_graph(request: GraphExecuteRequest):
    """Execute a workflow graph — runs all nodes in topological order."""
    try:
        from trainflow.kernel import execute_workflow
        graph = request.graph
        # Inject variables if provided
        if request.variables:
            graph["_variables"] = request.variables
        execution_id = await execute_workflow(graph)
        return GraphExecuteResponse(execution_id=execution_id, status="submitted")
    except Exception as e:
        logger.error("Graph execution failed: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/graph/execute-partial")
async def execute_partial_graph(request: dict):
    """Execute a subset of a workflow graph (upstream or downstream of a node)."""
    try:
        from trainflow.kernel import execute_partial

        graph = request.get("graph", {})
        node_id = request.get("node_id", "")
        mode = request.get("mode", "downstream")

        result = await execute_partial(graph, node_id, mode)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Partial execution failed: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/graph/execution-stop")
async def stop_execution(execution_id: str | None = None):
    """Stop/clear execution state and cached results."""
    try:
        from trainflow.kernel import clear_result_cache
        clear_result_cache(execution_id)
        return {"status": "stopped", "cleared": execution_id or "all"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/kernel/state", response_model=KernelStateResponse)
async def kernel_state():
    """Return current kernel state including VRAM and step count."""
    try:
        from trainflow.kernel import get_kernel_state
        state = await get_kernel_state()
        return KernelStateResponse(
            vram_used_mb=state.get("vram_used_mb", 0.0),
            vram_total_mb=state.get("vram_total_mb", 8192.0),
            variables=state.get("variables", {}),
            steps=state.get("step_count", 0),
            status=state.get("status", "idle"),
        )
    except Exception as e:
        logger.error("Kernel state query failed: %s", e)
        return KernelStateResponse(
            vram_used_mb=0.0, vram_total_mb=8192.0,
            variables={}, steps=0, status="error",
        )

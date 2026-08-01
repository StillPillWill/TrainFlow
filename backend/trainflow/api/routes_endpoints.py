"""REST API endpoint definitions for TrainFlow workflow routes."""
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from backend.trainflow.api.routes_models import *
from backend.trainflow.kernel import (
    get_nodes, validate_workflow, execute_workflow, execute_partial,
    get_kernel_state, save_workflow, load_workflow, clear_result_cache,
)

router = APIRouter()


@router.get("/nodes", response_model=list[NodeSchema])
async def list_nodes() -> list[NodeSchema]:
    """Return all available workflow nodes."""
    try:
        nodes = await get_nodes()
        return [NodeSchema(**n) for n in nodes]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/graph/validate", response_model=ValidationResponse)
async def validate_graph(graph: WorkflowGraph) -> ValidationResponse:
    """Validate a workflow graph for correctness."""
    try:
        await validate_workflow(graph.dict())
        return ValidationResponse(valid=True, errors=[])
    except ValueError as e:
        return ValidationResponse(valid=False, errors=[str(e)])


@router.post("/graph/execute", response_model=ExecutionResponse)
async def execute_graph(graph: WorkflowGraph) -> ExecutionResponse:
    """Submit a workflow graph for execution."""
    try:
        execution_id = await execute_workflow(graph.dict())
        return ExecutionResponse(execution_id=execution_id, status="pending")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/graph/execute-partial", response_model=PartialExecutionResponse)
async def execute_partial_graph(request: PartialExecutionRequest) -> PartialExecutionResponse:
    """Execute a subset of a workflow graph (upstream or downstream of a node)."""
    try:
        result = await execute_partial(
            request.graph.dict(),
            request.node_id,
            request.mode,
        )
        return PartialExecutionResponse(
            execution_id=result["execution_id"],
            status=result["status"],
            executed_nodes=result["executed_nodes"],
            results=result["results"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/graph/execution-stop")
async def stop_execution(execution_id: str | None = None):
    """Stop/clear execution state and cached results."""
    try:
        clear_result_cache(execution_id)
        return {"status": "stopped", "cleared": execution_id or "all"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/kernel/state", response_model=KernelStateResponse)
async def kernel_state() -> KernelStateResponse:
    """Return current kernel state including VRAM and step count."""
    try:
        state = await get_kernel_state()
        return KernelStateResponse(
            vram_used=state.get("vram_used_mb", 0.0),
            vram_total=state.get("vram_total_mb", 0.0),
            variables=state.get("variables", {}),
            step_count=state.get("step_count", 0),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/workflow/save", response_model=WorkflowSaveResponse)
async def save_workflow_endpoint(request: WorkflowSaveRequest) -> WorkflowSaveResponse:
    """Save a workflow graph with a given name."""
    try:
        workflow_id = await save_workflow(request.name, request.graph.dict())
        return WorkflowSaveResponse(workflow_id=workflow_id, status="saved")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workflow/load/{workflow_id}")
async def load_workflow_endpoint(workflow_id: str) -> dict:
    """Load a previously saved workflow by ID."""
    result = await load_workflow(workflow_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result

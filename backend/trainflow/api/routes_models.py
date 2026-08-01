"""Pydantic models for TrainFlow REST API routes."""
from typing import Any
from pydantic import BaseModel


class NodeSchema(BaseModel):
    """Schema for a workflow node."""
    name: str
    type: str
    schema: dict[str, Any]
    description: str = ""


class WorkflowGraph(BaseModel):
    """Schema for a workflow graph submission."""
    nodes: list[dict[str, Any]]
    edges: list[dict[str, str]]
    metadata: dict[str, Any] = {}


class ValidationResponse(BaseModel):
    """Response for graph validation."""
    valid: bool
    errors: list[str] = []


class ExecutionResponse(BaseModel):
    """Response for graph execution submission."""
    execution_id: str
    status: str


class PartialExecutionRequest(BaseModel):
    """Request body for partial (subset) graph execution."""
    graph: WorkflowGraph
    node_id: str
    mode: str  # "upstream" or "downstream"


class PartialExecutionResponse(BaseModel):
    """Response for partial graph execution."""
    execution_id: str
    status: str
    executed_nodes: list[str]
    results: dict[str, Any] = {}


class KernelStateResponse(BaseModel):
    """Response for kernel state query."""
    vram_used: float
    vram_total: float
    variables: dict[str, Any]
    step_count: int


class WorkflowSaveRequest(BaseModel):
    """Request body for saving a workflow."""
    name: str
    graph: WorkflowGraph


class WorkflowSaveResponse(BaseModel):
    """Response for saving a workflow."""
    workflow_id: str
    status: str

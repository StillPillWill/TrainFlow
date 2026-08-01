"""Agent models for TrainFlow API — Pydantic models for agent endpoints."""
from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel, Field


class NodeSchema(BaseModel):
    """Schema for a registered node type."""
    name: str
    description: str = ""
    input_schema: dict[str, Any] = Field(default_factory=dict)
    output_schema: dict[str, Any] = Field(default_factory=dict)


class SchemaResponse(BaseModel):
    """Response for /agent/v1/schema."""
    nodes: list[NodeSchema] = Field(default_factory=list)


class NodeSynthesizeRequest(BaseModel):
    """Request for /agent/v1/node/synthesize."""
    name: str
    description: str = ""
    input_schema: dict[str, Any] = Field(default_factory=dict)
    output_schema: dict[str, Any] = Field(default_factory=dict)
    code: str = ""


class NodeSynthesizeResponse(BaseModel):
    """Response for /agent/v1/node/synthesize."""
    status: str
    node_name: str


class GraphValidateRequest(BaseModel):
    """Request for /agent/v1/graph/validate."""
    graph: dict[str, Any] = Field(default_factory=dict)


class GraphValidateResponse(BaseModel):
    """Response for /agent/v1/graph/validate."""
    valid: bool
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class GraphExecuteRequest(BaseModel):
    """Request for /agent/v1/graph/execute."""
    graph: dict[str, Any] = Field(default_factory=dict)
    variables: dict[str, Any] = Field(default_factory=dict)


class GraphExecuteResponse(BaseModel):
    """Response for /agent/v1/graph/execute."""
    execution_id: str
    status: str


class KernelStateResponse(BaseModel):
    """Response for /agent/v1/kernel/state."""
    vram_used_mb: float = 0.0
    vram_total_mb: float = 8192.0
    variables: dict[str, Any] = Field(default_factory=dict)
    steps: int = 0
    status: str = "idle"


class AgentEvent(BaseModel):
    """An event emitted by the agent during workflow execution."""
    event_type: str
    node_id: Optional[str] = None
    graph_id: Optional[str] = None
    payload: dict[str, Any] = Field(default_factory=dict)
    timestamp: float = 0.0

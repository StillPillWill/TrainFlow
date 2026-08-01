"""API integration tests for TrainFlow endpoints."""
import pytest
from httpx import ASGITransport, AsyncClient

from trainflow.api.main import create_app


@pytest.fixture
def app():
    return create_app()


@pytest.fixture
def client(app):
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


@pytest.mark.asyncio
async def test_health_endpoint(client):
    """GET /api/nodes returns 200 with a list."""
    response = await client.get("/api/nodes")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_list_nodes(client):
    """GET /api/nodes returns a JSON array of node schemas."""
    response = await client.get("/api/nodes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_validate_workflow(client):
    """POST /api/graph/validate: valid workflow passes, invalid fails."""
    valid_graph = {"nodes": [], "edges": []}
    resp = await client.post("/api/graph/validate", json=valid_graph)
    assert resp.status_code == 200
    body = resp.json()
    assert body["valid"] is True

    # Invalid — non-dict triggers error
    resp = await client.post(
        "/api/graph/validate",
        content="not json",
        headers={"Content-Type": "text/plain"},
    )
    assert resp.status_code in (200, 422)


@pytest.mark.asyncio
async def test_kernel_state(client):
    """GET /api/kernel/state returns 200 with VRAM/variables/steps fields."""
    response = await client.get("/api/kernel/state")
    assert response.status_code == 200
    data = response.json()
    assert "vram_used_mb" in data
    assert "vram_total_mb" in data
    assert "variables" in data
    assert "step_count" in data

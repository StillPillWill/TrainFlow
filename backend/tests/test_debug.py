"""Debug: check what NODE_CLASSES contains."""
import pytest
from httpx import ASGITransport, AsyncClient
from trainflow.api.main import create_app


@pytest.mark.asyncio
async def test_debug_nodes():
    from trainflow.nodes.standard import NODE_CLASSES
    print(f"\nNODE_CLASSES: {len(NODE_CLASSES)} items")
    for name, cls in NODE_CLASSES.items():
        print(f"  {name}: {cls}")

    app = create_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/nodes")
        print(f"\nGET /api/nodes -> status={resp.status_code}")
        print(f"  body: {resp.json()}")
        assert resp.status_code == 200

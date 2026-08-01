"""Tests for trainflow.api.websocket — loads module via importlib
to avoid __init__.py route import chain."""
import asyncio
import importlib.util
import os
import sys

import pytest

# Load websocket.py as standalone module (skip __init__.py)
_WS = os.path.join(
    os.path.dirname(__file__), "..", "trainflow", "api", "websocket.py"
)
_spec = importlib.util.spec_from_file_location("websocket", _WS)
_ws = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_ws)


@pytest.fixture
def cm():
    return _ws.ConnectionManager()


def test_initial_connections_empty(cm):
    assert cm.active_connections == []


def test_initial_connections_type(cm):
    assert isinstance(cm.active_connections, list)


def test_singleton_manager():
    assert isinstance(_ws.manager, _ws.ConnectionManager)
    assert _ws.manager.active_connections == []


def test_broadcast_with_no_connections(cm):
    asyncio.run(cm.broadcast({"type": "test"}))
    assert cm.active_connections == []


def test_disconnect_missing_noop(cm):
    class FakeWS:
        pass

    async def _test():
        await cm.disconnect(FakeWS())

    asyncio.run(_test())


def test_broadcast_removes_dead_connection(cm):
    class FakeWS:
        async def send_json(self, msg):
            raise ConnectionError("dead")

    async def _test():
        ws = FakeWS()
        cm.active_connections.append(ws)
        await cm.broadcast({"type": "ping"})
        assert ws not in cm.active_connections

    asyncio.run(_test())


def test_all_exports_are_async():
    for name in ("websocket_endpoint", "broadcast_metric",
                 "broadcast_kernel_state", "broadcast_agent_event"):
        fn = getattr(_ws, name)
        assert asyncio.iscoroutinefunction(fn), f"{name} is not async"

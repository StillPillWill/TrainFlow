"""Agent events router — WebSocket endpoint for streaming agent events."""
from __future__ import annotations

import json
import time
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(prefix="/agent/v1/events", tags=["agent-events"])

# Simple connection manager for agent event streams
_connections: list[WebSocket] = []


async def _broadcast(event: dict):
    """Send event to all connected clients."""
    dead = []
    for ws in _connections:
        try:
            await ws.send_json(event)
        except Exception:
            dead.append(ws)
    for ws in dead:
        _connections.remove(ws)


@router.websocket("")
async def agent_events_ws(websocket: WebSocket):
    """WebSocket endpoint at /agent/v1/events for streaming agent events."""
    await websocket.accept()
    _connections.append(websocket)
    try:
        await websocket.send_json({"type": "connected", "timestamp": time.time()})
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
            except json.JSONDecodeError:
                msg = {"raw": data}
            await websocket.send_json({"type": "ack", "data": msg, "timestamp": time.time()})
    except WebSocketDisconnect:
        if websocket in _connections:
            _connections.remove(websocket)


async def emit_agent_event(event_type: str, payload: dict):
    """Push an agent event to all connected clients."""
    await _broadcast({
        "type": "agent_event",
        "event": event_type,
        "payload": payload,
        "timestamp": time.time(),
    })

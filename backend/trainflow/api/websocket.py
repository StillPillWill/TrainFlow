"""
WebSocket connection manager for trainflow API.
Handles real-time bidirectional communication with clients.
"""
import json
import time

from fastapi import WebSocket, WebSocketDisconnect


class ConnectionManager:
    """Manages active WebSocket connections."""

    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    async def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        """Send JSON message to all connected clients."""
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        for conn in disconnected:
            await self.disconnect(conn)


manager = ConnectionManager()


async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint at /ws."""
    await manager.connect(websocket)
    connection_id = id(websocket)
    try:
        await manager.broadcast({
            "type": "welcome",
            "connection_id": connection_id
        })
        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
            except json.JSONDecodeError:
                message = {"raw": data}
            echo = {
                "type": "echo",
                "connection_id": connection_id,
                "data": message,
                "timestamp": time.time()
            }
            await websocket.send_json(echo)
    except WebSocketDisconnect:
        await manager.disconnect(websocket)


async def broadcast_metric(metric_name: str, value):
    """Push metric updates to all clients."""
    await manager.broadcast({
        "type": "metric",
        "name": metric_name,
        "value": value
    })


async def broadcast_kernel_state(state: dict):
    """Push kernel state snapshots to all clients."""
    await manager.broadcast({
        "type": "kernel_state",
        "state": state
    })


async def broadcast_agent_event(event_type: str, payload: dict):
    """Push agent lifecycle events to all clients."""
    await manager.broadcast({
        "type": "agent_event",
        "event": event_type,
        "payload": payload
    })

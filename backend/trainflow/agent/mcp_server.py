"""MCP server wrapping TrainFlow backend as MCP tools and resources."""

from __future__ import annotations

from mcp.server import Server
from mcp.server.sse import SseServerTransport
from starlette.applications import Starlette
from starlette.routing import Mount

from .mcp_tools import (
    handle_execute_graph, handle_get_kernel_state,
    handle_list_nodes, handle_synthesize_node, handle_validate_graph,
)

TOOLS = {
    "list_nodes": ("List all registered nodes", {}, handle_list_nodes),
    "validate_graph": ("Validate a workflow graph", {"workflow": {"type": "object"}}, handle_validate_graph),
    "execute_graph": ("Execute a workflow graph", {"workflow": {"type": "object"}}, handle_execute_graph),
    "get_kernel_state": ("Get current kernel state", {}, handle_get_kernel_state),
    "synthesize_node": ("Synthesize a node from source", {"source": {"type": "string"}, "name": {"type": "string"}}, handle_synthesize_node),
}


def create_mcp_server() -> Server:
    server = Server("trainflow", version="0.1.0")

    @server.list_tools()
    async def _():
        return [{"name": n, "description": d, "inputSchema": {"type": "object", **s}} for n, d, s, _ in TOOLS.values()]

    @server.call_tool()
    async def _(name: str, arguments: dict):
        result = await TOOLS[name][2](arguments)
        return [{"type": "text", "text": str(result)}]

    return server


def create_mcp_app() -> Starlette:
    server = create_mcp_server()
    sse = SseServerTransport("/messages/")

    async def sse_handler(request):
        async with sse.connect_sse(request.scope, request.receive, request.send) as streams:
            await server.run(streams[0], streams[1], server.create_initialization_options())

    return Starlette(
        routes=[
            Mount("/sse", app=sse_handler),
            Mount("/messages", app=sse.handle_post_message),
        ],
    )

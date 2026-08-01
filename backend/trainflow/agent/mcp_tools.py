"""MCP tool handlers — plain async functions returning dicts for MCP JSON-RPC."""

from __future__ import annotations

from pathlib import Path

_CUSTOM_DIR = Path(__file__).resolve().parent.parent / "nodes" / "custom"


async def handle_list_nodes() -> dict:
    try:
        from trainflow.nodes.registry import NodeRegistry

        reg = NodeRegistry()
        names = reg.list_nodes()
        nodes = [{"name": n, "schema": reg.get_schema(n)} for n in names]
        return {"nodes": nodes, "count": len(nodes)}
    except Exception as exc:
        return {"error": {"code": -32000, "message": str(exc)}}


async def handle_validate_graph(arguments: dict) -> dict:
    try:
        from trainflow.graph.validator import GraphValidator

        errors = GraphValidator().validate(arguments["workflow"])
        return {
            "valid": len(errors) == 0,
            "errors": [
                {"node_id": e.node_id, "message": e.message, "severity": e.severity}
                for e in errors
            ],
        }
    except Exception as exc:
        return {"error": {"code": -32000, "message": str(exc)}}


async def handle_execute_graph(arguments: dict) -> dict:
    try:
        from trainflow.graph.compiler import GraphCompiler
        from trainflow.kernel.manager import KernelManager

        source = GraphCompiler().compile(arguments["workflow"])
        output = await KernelManager().execute(source)
        return {"status": "executed", "output": output}
    except Exception as exc:
        return {"error": {"code": -32000, "message": str(exc)}}


async def handle_get_kernel_state() -> dict:
    try:
        from trainflow.kernel.manager import KernelManager

        state = KernelManager().state()
        return {
            "is_alive": state.get("is_alive", False),
            "variables": state.get("variables", []),
            "memory_usage": state.get("memory_usage", "unknown"),
        }
    except Exception as exc:
        return {"error": {"code": -32000, "message": str(exc)}}


async def handle_synthesize_node(arguments: dict) -> dict:
    try:
        from trainflow.nodes.registry import NodeRegistry

        name: str = arguments["name"]
        source: str = arguments["source"]
        _CUSTOM_DIR.mkdir(parents=True, exist_ok=True)
        dest = _CUSTOM_DIR / f"{name}.py"
        dest.write_text(source, encoding="utf-8")
        # Hot-reload: import and register
        import importlib

        spec = importlib.util.spec_from_file_location(
            f"trainflow.nodes.custom.{name}", dest
        )
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        cls = getattr(mod, name)
        NodeRegistry.register(cls)
        return {"status": "registered", "node_name": name}
    except Exception as exc:
        return {"error": {"code": -32000, "message": str(exc)}}

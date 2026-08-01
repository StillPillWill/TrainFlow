"""TrainFlow graph compiler — converts workflow JSON AST to executable Python code."""
from __future__ import annotations

from typing import Any


class GraphCompiler:
    """Compiles a workflow graph dict into executable Python source code."""

    def compile(self, workflow: dict[str, Any]) -> str:
        """Compile a workflow graph to Python source code.

        Args:
            workflow: Dict with 'nodes' (list of node dicts) and 'edges' (list of edge dicts).

        Returns:
            Python source code string.
        """
        nodes = workflow.get("nodes", [])
        edges = workflow.get("edges", [])

        lines: list[str] = [
            "# Auto-generated TrainFlow workflow code",
            "import torch",
            "",
        ]

        # Topological sort
        order = self._topological_sort(nodes, edges)

        node_map = {n["id"]: n for n in nodes}
        for node_id in order:
            node = node_map.get(node_id)
            if node is None:
                continue
            node_type = node.get("type", "unknown")
            params = node.get("params", {})
            param_str = ", ".join(f"{k}={v!r}" for k, v in params.items())
            lines.append(f"# Node: {node_id} ({node_type})")
            lines.append(f"{node_id} = {node_type}({param_str})")

        lines.append("")
        lines.append("# Execute nodes in order")
        for node_id in order:
            lines.append(f"if hasattr({node_id}, 'run'): {node_id}.run()")

        return "\n".join(lines)

    def _topological_sort(
        self, nodes: list[dict], edges: list[dict]
    ) -> list[str]:
        """Return node IDs in topological order."""
        node_ids = [n["id"] for n in nodes]
        in_degree: dict[str, int] = {nid: 0 for nid in node_ids}
        adj: dict[str, list[str]] = {nid: [] for nid in node_ids}

        for edge in edges:
            src = edge.get("source", "")
            tgt = edge.get("target", "")
            if src in adj and tgt in in_degree:
                adj[src].append(tgt)
                in_degree[tgt] += 1

        queue = [nid for nid, deg in in_degree.items() if deg == 0]
        result: list[str] = []

        while queue:
            current = queue.pop(0)
            result.append(current)
            for neighbor in adj.get(current, []):
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)

        # Add any remaining nodes (cycles or disconnected)
        for nid in node_ids:
            if nid not in result:
                result.append(nid)

        return result

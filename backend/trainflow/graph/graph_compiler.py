from .graph_topo import topo_sort, validate_links
from typing import Dict, List


class GraphCompiler:
    """Compiles a workflow graph into Python source code."""

    def __init__(self):
        self._cache = {}

    def compile(self, workflow: dict) -> str:
        nodes = workflow.get("nodes", {})
        links = workflow.get("links", [])
        validate_links(nodes, links)
        sorted_ids = topo_sort(nodes, links)
        lines = [self._emit_node(nid, nodes[nid]) for nid in sorted_ids]
        lines += [self._emit_link(link) for link in links]
        return "\n".join(lines)

    def _emit_node(self, node_id, node) -> str:
        return f"_TRAINFLOW_CACHE[{node_id!r}] = {node['type']}(**{node['properties']!r})"

    def _emit_link(self, link) -> str:
        return f"_TRAINFLOW_CACHE[{link['target']!r}].set_input(_TRAINFLOW_CACHE[{link['source']!r}])"

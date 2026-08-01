"""Topological sort and link validation for workflow DAGs."""
from collections import deque
from typing import Dict, List
import warnings
from .errors import GraphCycleError


def topo_sort(nodes: dict, links: list) -> List[str]:
    """Kahn's algorithm — returns ordered node IDs or raises GraphCycleError."""
    adj: Dict[str, List[str]] = {nid: [] for nid in nodes}
    in_degree: Dict[str, int] = {nid: 0 for nid in nodes}
    for link in links:
        src, tgt = link["source"], link["target"]
        adj.setdefault(src, []).append(tgt)
        in_degree[tgt] = in_degree.get(tgt, 0) + 1
    queue = deque(nid for nid, deg in in_degree.items() if deg == 0)
    order: List[str] = []
    while queue:
        nid = queue.popleft()
        order.append(nid)
        for nb in adj.get(nid, []):
            in_degree[nb] -= 1
            if in_degree[nb] == 0:
                queue.append(nb)
    if len(order) != len(nodes):
        remaining = [nid for nid in nodes if nid not in order]
        raise GraphCycleError(f"Cyclic dependency detected involving: {remaining}")
    return order


def validate_links(nodes: dict, links: list) -> List[str]:
    """Find nodes not appearing in any link; emit warnings for each."""
    connected = set()
    for link in links:
        connected.add(link["source"])
        connected.add(link["target"])
    disconnected = [nid for nid in nodes if nid not in connected]
    for nid in disconnected:
        warnings.warn(f"Disconnected node: {nid}", UserWarning)
    return disconnected

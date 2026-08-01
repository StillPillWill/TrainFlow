"""TrainFlow kernel-side memory cache for the IPyKernel bridge."""
from typing import Any

_TRAINFLOW_CACHE: dict[str, dict[int, Any]] = {}
_DIRTY_NODES: set[str] = set()


def store(node_id: str, slot_index: int, obj: Any) -> None:
    """Insert/update an object at a deterministic handle."""
    _TRAINFLOW_CACHE.setdefault(node_id, {})[slot_index] = obj
    mark_dirty(node_id)


def retrieve(node_id: str, slot_index: int) -> Any | None:
    """Fetch object by handle, return None if missing."""
    return _TRAINFLOW_CACHE.get(node_id, {}).get(slot_index)


def mark_dirty(node_id: str) -> None:
    """Add *node_id* to the dirty-node set."""
    _DIRTY_NODES.add(node_id)


def is_dirty(node_id: str) -> bool:
    """Return True if *node_id* is dirty, else False."""
    return node_id in _DIRTY_NODES


def clear_node(node_id: str) -> None:
    """Remove all slots for a node and its dirty flag."""
    _TRAINFLOW_CACHE.pop(node_id, None)
    _DIRTY_NODES.discard(node_id)

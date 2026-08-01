import pytest
from trainflow.kernel.cache import (
    store, retrieve, clear_node,
    _TRAINFLOW_CACHE, _DIRTY_NODES,
)


@pytest.fixture(autouse=True)
def _reset():
    _TRAINFLOW_CACHE.clear()
    _DIRTY_NODES.clear()
    yield
    _TRAINFLOW_CACHE.clear()
    _DIRTY_NODES.clear()


def test_cache_store_and_retrieve():
    store("n1", 0, {"data": 1})
    assert retrieve("n1", 0) == {"data": 1}
    assert retrieve("n1", 1) is None
    assert retrieve("missing", 0) is None


def test_cache_dirty_tracking():
    store("n1", 0, "x")
    assert "n1" in _DIRTY_NODES
    clear_node("n1")
    assert "n1" not in _DIRTY_NODES


def test_cache_clear_node():
    store("n1", 0, "a")
    store("n1", 1, "b")
    store("n1", 2, "c")
    clear_node("n1")
    assert retrieve("n1", 0) is None
    assert retrieve("n1", 1) is None
    assert retrieve("n1", 2) is None

"""Smoke tests for cache.py data store section (PART 1)."""
from trainflow.kernel.cache import store, retrieve, _TRAINFLOW_CACHE


def setup_function():
    _TRAINFLOW_CACHE.clear()


def test_store_and_retrieve():
    store("n1", 0, {"data": 1})
    assert retrieve("n1", 0) == {"data": 1}


def test_missing_slot_returns_none():
    store("n1", 0, "x")
    assert retrieve("n1", 1) is None


def test_missing_node_returns_none():
    assert retrieve("missing", 0) is None


def test_overwrite():
    store("n1", 0, "a")
    store("n1", 0, "b")
    assert retrieve("n1", 0) == "b"


def test_multiple_slots():
    store("n1", 0, "a")
    store("n1", 1, "b")
    store("n1", 2, "c")
    assert retrieve("n1", 0) == "a"
    assert retrieve("n1", 1) == "b"
    assert retrieve("n1", 2) == "c"

"""Tests for graph_topo.py — topo_sort and validate_links."""
import warnings
import pytest
from trainflow.graph.graph_topo import topo_sort, validate_links
from trainflow.graph.errors import GraphCycleError


class TestTopoSort:
    def test_linear_chain(self):
        nodes = {"a": {}, "b": {}, "c": {}}
        links = [{"source": "a", "target": "b"}, {"source": "b", "target": "c"}]
        assert topo_sort(nodes, links) == ["a", "b", "c"]

    def test_diamond(self):
        nodes = {"n1": {}, "n2": {}, "n3": {}, "n4": {}}
        links = [
            {"source": "n1", "target": "n2"},
            {"source": "n1", "target": "n3"},
            {"source": "n2", "target": "n4"},
            {"source": "n3", "target": "n4"},
        ]
        result = topo_sort(nodes, links)
        assert result.index("n1") < result.index("n2")
        assert result.index("n1") < result.index("n3")
        assert result.index("n2") < result.index("n4")
        assert result.index("n3") < result.index("n4")

    def test_single_node(self):
        assert topo_sort({"a": {}}, []) == ["a"]

    def test_cycle_raises(self):
        nodes = {"a": {}, "b": {}, "c": {}}
        links = [
            {"source": "a", "target": "b"},
            {"source": "b", "target": "c"},
            {"source": "c", "target": "a"},
        ]
        with pytest.raises(GraphCycleError, match="Cyclic dependency"):
            topo_sort(nodes, links)


class TestValidateLinks:
    def test_all_connected(self):
        nodes = {"a": {}, "b": {}}
        links = [{"source": "a", "target": "b"}]
        with warnings.catch_warnings(record=True) as w:
            warnings.simplefilter("always")
            result = validate_links(nodes, links)
            assert result == []
            assert len(w) == 0

    def test_disconnected_warns(self):
        nodes = {"a": {}, "b": {}, "c": {}}
        links = [{"source": "a", "target": "b"}]
        with warnings.catch_warnings(record=True) as w:
            warnings.simplefilter("always")
            result = validate_links(nodes, links)
            assert result == ["c"]
            assert len(w) == 1
            assert "Disconnected node: c" in str(w[0].message)

    def test_no_links_all_disconnected(self):
        nodes = {"x": {}, "y": {}}
        with warnings.catch_warnings(record=True) as w:
            warnings.simplefilter("always")
            result = validate_links(nodes, [])
            assert sorted(result) == ["x", "y"]
            assert len(w) == 2

import pytest
from trainflow.graph.compiler import GraphCompiler

workflow = {
    "nodes": [
        {"id": "n1", "type": "Source", "params": {}},
        {"id": "n2", "type": "ProcessA", "params": {}},
        {"id": "n3", "type": "ProcessB", "params": {}},
        {"id": "n4", "type": "Merge", "params": {}},
    ],
    "edges": [
        {"source": "n1", "target": "n2"},
        {"source": "n1", "target": "n3"},
        {"source": "n2", "target": "n4"},
        {"source": "n3", "target": "n4"},
    ],
}


class TestDiamondGraphCompiler:
    def setup_method(self):
        self.compiler = GraphCompiler()

    def test_diamond_compilation_order(self):
        output = self.compiler.compile(workflow)
        lines = output.splitlines()

        idx = {}
        for i, line in enumerate(lines):
            for nid in ("n1", "n2", "n3", "n4"):
                if line.startswith(f"{nid} ="):
                    idx[nid] = i

        assert idx["n2"] > idx["n1"]
        assert idx["n3"] > idx["n1"]
        assert idx["n4"] > idx["n2"]
        assert idx["n4"] > idx["n3"]

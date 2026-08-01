import pytest

GraphCompiler = pytest.importorskip("trainflow.graph.compiler").GraphCompiler

workflow = {
    "nodes": [
        {"id": "n1", "type": "DataLoader", "params": {"path": "data.csv"}},
        {"id": "n2", "type": "Preprocessor", "params": {"method": "normalize"}},
        {"id": "n3", "type": "Model", "params": {"algo": "rf"}},
    ],
    "edges": [
        {"source": "n1", "target": "n2"},
        {"source": "n2", "target": "n3"},
    ]
}


class TestLinearGraphCompiler:
    def setup_method(self):
        self.compiler = GraphCompiler()

    def test_linear_compilation_order(self):
        output = self.compiler.compile(workflow)

        assert "DataLoader" in output
        assert "Preprocessor" in output
        assert "Model" in output

        lines = output.splitlines()
        idx_loader = next(i for i, l in enumerate(lines) if "DataLoader" in l)
        idx_preproc = next(i for i, l in enumerate(lines) if "Preprocessor" in l)
        idx_model = next(i for i, l in enumerate(lines) if "Model" in l)

        assert idx_loader < idx_preproc < idx_model

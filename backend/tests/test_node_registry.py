"""Tests for NodeRegistry — registration, schema, and retrieval."""
import pytest

from trainflow.nodes.base import TrainFlowNode
from trainflow.nodes.registry import NodeRegistry


@pytest.fixture
def fresh_registry():
    """Provide a fresh NodeRegistry with cleared class-level state."""
    NodeRegistry.NODES.clear()
    yield NodeRegistry
    NodeRegistry.NODES.clear()


def test_node_registration(fresh_registry):
    """Registered node appears in list_nodes()."""

    class MockNode(TrainFlowNode):
        NODE_NAME = "TestNode"
        CATEGORY = "test"
        INPUT_TYPES = {"x": ("FLOAT",)}
        RETURN_TYPES = ("FLOAT",)

    fresh_registry.register(MockNode)
    assert "TestNode" in fresh_registry.list_nodes()


def test_node_schema_contains_category(fresh_registry):
    """Schema includes category and inputs from the node class."""

    class MockNode(TrainFlowNode):
        NODE_NAME = "MockNode"
        CATEGORY = "utils"
        INPUT_TYPES = {"a": ("INT",)}

    fresh_registry.register(MockNode)
    schema = fresh_registry.get_schema("MockNode")
    assert schema["category"] == "utils"
    assert schema["inputs"] == {"a": ("INT",)}


def test_get_node_class_returns_type(fresh_registry):
    """get_node_class() returns the exact class object."""

    class MockNode(TrainFlowNode):
        NODE_NAME = "MockNode"

    fresh_registry.register(MockNode)
    assert fresh_registry.get_node_class("MockNode") is MockNode


def test_scan_directory_discovers_nodes(fresh_registry, tmp_path):
    """scan_directory picks up TrainFlowNode subclasses and ignores bad files."""

    good_file = tmp_path / "good_node.py"
    good_file.write_text(
        "from trainflow.nodes.base import TrainFlowNode\n"
        "\n"
        "class ScannedNode(TrainFlowNode):\n"
        '    NODE_NAME = "ScannedNode"\n'
        '    CATEGORY = "scanned"\n'
    )

    fresh_registry.scan_directory(tmp_path)
    assert "ScannedNode" in fresh_registry.list_nodes()

    # Syntax-error file should not blow up scan_directory
    bad_file = tmp_path / "broken.py"
    bad_file.write_text("def broken(")
    fresh_registry.scan_directory(tmp_path)  # no exception expected

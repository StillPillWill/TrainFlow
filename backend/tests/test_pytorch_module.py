"""Tests for PyTorchModuleNode."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from trainflow.nodes.standard.pytorch_module import PyTorchModuleNode


def test_input_types():
    inputs = PyTorchModuleNode.INPUT_TYPES()
    assert "model" in inputs["required"]
    assert "device" in inputs["optional"]
    assert inputs["optional"]["device"][1]["default"] == "cpu"


def test_class_attributes():
    assert PyTorchModuleNode.RETURN_TYPES == ("MODEL",)
    assert PyTorchModuleNode.RETURN_NAMES == ("model",)
    assert PyTorchModuleNode.FUNCTION == "wrap"
    assert PyTorchModuleNode.CATEGORY == "Architectures"


def test_wrap_returns_tuple():
    import torch
    node = PyTorchModuleNode()
    model = torch.nn.Linear(10, 5)
    result = node.wrap(model, "cpu")
    assert isinstance(result, tuple)
    assert len(result) == 1
    assert result[0] is model


def test_wrap_moves_device():
    import torch
    node = PyTorchModuleNode()
    model = torch.nn.Linear(10, 5)
    result = node.wrap(model, "cpu")
    assert next(result[0].parameters()).device.type == "cpu"

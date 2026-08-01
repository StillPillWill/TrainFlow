import pytest
import torch
import torch.nn as nn

from trainflow.nodes.standard.optimizer import OptimizerNode


class _DummyModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.fc = nn.Linear(10, 2)

    def forward(self, x):
        return self.fc(x)


def test_input_types_required_keys():
    types = OptimizerNode.INPUT_TYPES()
    assert "model" in types["required"]
    assert "lr" in types["optional"]
    assert "weight_decay" in types["optional"]


def test_input_types_ranges():
    types = OptimizerNode.INPUT_TYPES()
    lr_spec = types["optional"]["lr"]
    assert lr_spec[1]["default"] == pytest.approx(0.001)
    assert lr_spec[1]["min"] == pytest.approx(1e-6)
    assert lr_spec[1]["max"] == pytest.approx(1.0)
    wd_spec = types["optional"]["weight_decay"]
    assert wd_spec[1]["default"] == pytest.approx(0.01)


def test_class_attributes():
    assert OptimizerNode.RETURN_TYPES == ("OPTIMIZER",)
    assert OptimizerNode.RETURN_NAMES == ("optimizer",)
    assert OptimizerNode.FUNCTION == "create"
    assert OptimizerNode.CATEGORY == "Training/Optimizers"


def test_create_returns_adamw():
    model = _DummyModel()
    node = OptimizerNode()
    result = node.create(model)
    assert isinstance(result, tuple)
    assert len(result) == 1
    opt = result[0]
    assert isinstance(opt, torch.optim.AdamW)


def test_create_custom_lr_and_weight_decay():
    model = _DummyModel()
    node = OptimizerNode()
    (opt,) = node.create(model, lr=0.01, weight_decay=0.1)
    assert isinstance(opt, torch.optim.AdamW)
    # AdamW stores param_groups; check lr propagated
    assert opt.param_groups[0]["lr"] == pytest.approx(0.01)
    assert opt.param_groups[0]["weight_decay"] == pytest.approx(0.1)


def test_create_default_params():
    model = _DummyModel()
    node = OptimizerNode()
    (opt,) = node.create(model)
    assert opt.param_groups[0]["lr"] == pytest.approx(0.001)
    assert opt.param_groups[0]["weight_decay"] == pytest.approx(0.01)


def test_create_optimizer_can_step():
    model = _DummyModel()
    node = OptimizerNode()
    (opt,) = node.create(model)
    x = torch.randn(4, 10)
    loss = model(x).sum()
    loss.backward()
    opt.step()  # should not raise

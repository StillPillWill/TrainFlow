"""Tests for trainflow.graph.validator.GraphValidator"""
import pytest
from trainflow.graph.validator import (
    GraphValidator,
    ValidationError,
    Workflow,
    Node,
    Connection,
    Pin,
)


def _make_workflow(nodes, connections):
    """Shorthand: build a Workflow from node/connection specs."""
    return Workflow(nodes=nodes, connections=connections)


def test_type_mismatch_rejected():
    """Float output connected to string input should produce an error."""
    wf = _make_workflow(
        nodes=[
            Node(id="n1", type="DataLoader",
                 outputs=[Pin(name="data", type="float")]),
            Node(id="n2", type="Optimizer",
                 inputs=[Pin(name="weights", type="string")]),
        ],
        connections=[
            Connection(source_node_id="n1", source_pin_index=0,
                       target_node_id="n2", target_pin_index=0),
        ],
    )
    errors = GraphValidator().validate(wf)
    assert len(errors) > 0
    assert any(e.severity == "error" for e in errors)
    assert any("type" in e.message.lower() for e in errors)


def test_valid_connections_pass():
    """Matching types (float->float, string->string) should pass."""
    wf = _make_workflow(
        nodes=[
            Node(id="n1", type="DataLoader",
                 outputs=[Pin(name="data", type="float"),
                          Pin(name="label", type="string")]),
            Node(id="n2", type="PyTorchModule",
                 inputs=[Pin(name="input", type="float"),
                         Pin(name="target", type="string")]),
        ],
        connections=[
            Connection(source_node_id="n1", source_pin_index=0,
                       target_node_id="n2", target_pin_index=0),
            Connection(source_node_id="n1", source_pin_index=1,
                       target_node_id="n2", target_pin_index=1),
        ],
    )
    errors = GraphValidator().validate(wf)
    assert errors == []


def test_cycle_detection():
    """A cycle A->B->C->A should be detected."""
    wf = _make_workflow(
        nodes=[
            Node(id="A", type="DataLoader",
                 inputs=[Pin(name="inp", type="float")],
                 outputs=[Pin(name="out", type="float")]),
            Node(id="B", type="PyTorchModule",
                 inputs=[Pin(name="inp", type="float")],
                 outputs=[Pin(name="out", type="float")]),
            Node(id="C", type="Optimizer",
                 inputs=[Pin(name="inp", type="float")],
                 outputs=[Pin(name="out", type="float")]),
        ],
        connections=[
            Connection(source_node_id="A", source_pin_index=0,
                       target_node_id="B", target_pin_index=0),
            Connection(source_node_id="B", source_pin_index=0,
                       target_node_id="C", target_pin_index=0),
            Connection(source_node_id="C", source_pin_index=0,
                       target_node_id="A", target_pin_index=0),
        ],
    )
    errors = GraphValidator().validate(wf)
    assert len(errors) > 0
    assert any("cycle" in e.message.lower() for e in errors)

"""Tests for SelfHealEngine — exception interception and payload construction."""

import pytest
from trainflow.agent.self_heal import SelfHealEngine


def test_exception_intercept_captures_context():
    """_enrich_context returns error_type, message, and node_id from a real exception."""
    engine = SelfHealEngine()

    try:
        raise RuntimeError("deliberate test failure")
    except RuntimeError as exc:
        context = engine._enrich_context(
            RuntimeError, exc, node_id="test_node", node_type="op",
        )

    assert isinstance(context, dict)
    assert context["error_type"] == "RuntimeError"
    assert context["message"] == "deliberate test failure"
    assert context["node_id"] == "test_node"
    assert "node_type" in context
    assert "tensor_info" in context


def test_payload_structure():
    """_build_payload produces all required fields with status == 'error'."""
    engine = SelfHealEngine()

    context = {
        "error_type": "ValueError",
        "node_id": "my_node",
        "message": "pin mismatch",
        "node_inputs": {"x": 1},
        "tensor_info": {},
        "vram_state": {},
    }
    payload = engine._build_payload(context)

    required = {"status", "error_type", "node_id", "message", "node_inputs", "suggested_fix"}
    assert required.issubset(payload.keys())
    assert payload["status"] == "error"
    assert payload["error_type"] == "ValueError"
    assert payload["node_id"] == "my_node"

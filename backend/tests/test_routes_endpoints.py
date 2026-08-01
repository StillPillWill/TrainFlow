"""Smoke tests for routes_endpoints.py — import, router shape, endpoint count."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from trainflow.api.routes_endpoints import (
    router, list_nodes, validate_graph, execute_graph,
    execute_partial_graph, stop_execution,
    kernel_state, save_workflow_endpoint, load_workflow_endpoint,
)


def test_router_is_api_router():
    from fastapi import APIRouter
    assert isinstance(router, APIRouter)


def test_router_has_no_prefix():
    assert router.prefix == ""


def test_eight_endpoints_defined():
    assert len(router.routes) == 8


def test_all_expected_functions_are_async():
    import inspect
    for fn in [list_nodes, validate_graph, execute_graph,
               execute_partial_graph, stop_execution,
               kernel_state, save_workflow_endpoint, load_workflow_endpoint]:
        assert inspect.iscoroutinefunction(fn), f"{fn.__name__} not async"


def test_endpoint_paths():
    paths = {r.path for r in router.routes}
    assert "/nodes" in paths
    assert "/graph/validate" in paths
    assert "/graph/execute" in paths
    assert "/graph/execute-partial" in paths
    assert "/graph/execution-stop" in paths
    assert "/kernel/state" in paths
    assert "/workflow/save" in paths
    assert "/workflow/load/{workflow_id}" in paths

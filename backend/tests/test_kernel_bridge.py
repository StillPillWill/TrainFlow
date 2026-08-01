"""Tests for the kernel bridge (KernelManager)."""
import pytest
from trainflow.kernel.manager import KernelManager


@pytest.fixture
def km():
    """Provide a KernelManager, ensuring cleanup after each test."""
    manager = KernelManager()
    yield manager
    try:
        if manager.is_alive():
            manager.shutdown()
    except Exception:
        pass


def test_kernel_starts_and_shuts_down(km):
    """KernelManager starts, reports alive, then shuts down cleanly."""
    started = km.start()
    assert started is True
    assert km.is_alive() is True

    km.shutdown()
    assert km.is_alive() is False


def test_kernel_executes_python_code(km):
    """KernelManager executes Python code and returns results."""
    km.start()
    result = km.execute("print(2 + 2)")

    assert result["status"] == "ok"
    assert "4" in result["result"]

    km.shutdown()

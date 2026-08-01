"""Dynamic directory scanning for TrainFlow node discovery."""
import importlib.util
import inspect
import logging
from pathlib import Path

from trainflow.nodes.base import TrainFlowNode

logger = logging.getLogger(__name__)


def scan_directory(registry, path: str | Path) -> int:
    """Walk *path* and register every TrainFlowNode subclass found.

    Returns the number of nodes successfully registered.
    """
    registered = 0
    for file in Path(path).rglob("*.py"):
        try:
            spec = importlib.util.spec_from_file_location(file.stem, file)
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
        except (ImportError, SyntaxError, AttributeError) as e:
            logger.warning("Skipping %s: %s", file, e)
            continue
        for _name, cls in inspect.getmembers(module, inspect.isclass):
            if issubclass(cls, TrainFlowNode) and cls is not TrainFlowNode:
                registry.register(cls)
                registered += 1
    return registered

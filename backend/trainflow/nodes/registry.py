"""Dynamic node registry for TrainFlow nodes."""

import importlib
import importlib.util
import inspect
import logging
import sys
from pathlib import Path

from .base import TrainFlowNode

logger = logging.getLogger(__name__)


class NodeRegistry:
    """Singleton-style registry that discovers, registers, and manages TrainFlow nodes."""

    NODES: dict[str, dict] = {}

    @classmethod
    def register(cls, node_class) -> None:
        """Register a TrainFlowNode subclass."""
        name = getattr(node_class, "NODE_NAME", None) or node_class.__name__
        if name in cls.NODES:
            raise ValueError(f"Node '{name}' is already registered")
        schema = {
            "name": name,
            "class": node_class,
            "category": getattr(node_class, "CATEGORY", ""),
            "inputs": getattr(node_class, "INPUT_TYPES", {}),
            "outputs": getattr(node_class, "RETURN_TYPES", ()),
            "output_names": getattr(node_class, "RETURN_NAMES", ()),
            "function": getattr(node_class, "FUNCTION", ""),
        }
        cls.NODES[name] = schema
        logger.debug(f"Registered node: {name}")

    @classmethod
    def list_nodes(cls) -> list[str]:
        """Return sorted list of all registered node names."""
        return sorted(cls.NODES.keys())

    @classmethod
    def get_schema(cls, name: str) -> dict:
        """Return the full schema dict for a node by name."""
        if name not in cls.NODES:
            raise KeyError(f"Node '{name}' not found")
        return cls.NODES[name]

    @classmethod
    def get_node_class(cls, name: str) -> type:
        """Return the class object for a node by name."""
        if name not in cls.NODES:
            raise KeyError(f"Node '{name}' not found")
        return cls.NODES[name]["class"]

    @classmethod
    def unregister(cls, name: str) -> None:
        """Remove a node by name."""
        if name not in cls.NODES:
            raise KeyError(f"Node '{name}' not found")
        del cls.NODES[name]

    @classmethod
    def scan_directory(cls, path: str | Path) -> None:
        """Walk .py files in directory and register any TrainFlowNode subclasses."""
        path = Path(path).resolve()
        for py_file in path.rglob("*.py"):
            if py_file.name == "__init__.py" or py_file.name.startswith("_"):
                continue
            # Compute module name relative to parent of path (e.g. trainflow.nodes.standard.data_loader)
            rel = py_file.relative_to(path.parent)
            module_name = "trainflow.nodes." + str(rel.with_suffix("")).replace("\\", ".").replace("/", ".")
            try:
                spec = importlib.util.spec_from_file_location(module_name, py_file)
                module = importlib.util.module_from_spec(spec)
                sys.modules[module_name] = module
                spec.loader.exec_module(module)
            except (ImportError, SyntaxError, AttributeError) as exc:
                logger.warning(f"Failed to import {py_file.name}: {exc}")
                continue
            for _name, obj in inspect.getmembers(module, inspect.isclass):
                if obj is TrainFlowNode:
                    continue
                # Accept either TrainFlowNode subclass OR ComfyUI-style class
                is_subclass = issubclass(obj, TrainFlowNode) if hasattr(obj, '__mro__') else False
                has_comfyui = hasattr(obj, 'INPUT_TYPES') and hasattr(obj, 'RETURN_TYPES')
                if (is_subclass or has_comfyui) and obj.__name__ != 'TrainFlowNode':
                    try:
                        cls.register(obj)
                    except ValueError:
                        logger.warning(f"Duplicate node registration skipped: {obj}")

"""Core registry methods for NodeRegistry — partial module.

scan_directory() lives in a separate compiler task and will be combined
by the integrator.
"""
import logging

from trainflow.nodes.base import TrainFlowNode

logger = logging.getLogger(__name__)


class NodeRegistry:
    """Singleton-style registry that discovers, registers, and manages TrainFlow nodes."""

    NODES: dict[str, dict] = {}

    @classmethod
    def register(cls, node_class: type[TrainFlowNode]) -> None:
        """Register a TrainFlowNode subclass."""
        name = getattr(node_class, "NODE_NAME", None) or node_class.__name__
        if name in cls.NODES:
            raise ValueError(f"Node '{name}' is already registered")
        schema = {
            "name": name,
            "class": node_class,
            "category": getattr(node_class, "CATEGORY", "Uncategorized"),
            "inputs": getattr(node_class, "INPUT_TYPES", []),
            "outputs": getattr(node_class, "RETURN_TYPES", []),
            "output_names": getattr(node_class, "RETURN_NAMES", []),
            "function": getattr(node_class, "FUNCTION", "run"),
        }
        cls.NODES[name] = schema
        logger.debug("Registered node: %s", name)

    @classmethod
    def list_nodes(cls) -> list[str]:
        """Return sorted list of registered node names."""
        return sorted(cls.NODES.keys())

    @classmethod
    def get_schema(cls, name: str) -> dict:
        """Return the full schema dict for a node by name."""
        try:
            return cls.NODES[name]
        except KeyError:
            raise KeyError(f"Node '{name}' not found") from None

    @classmethod
    def get_node_class(cls, name: str) -> type:
        """Return the class object for a node by name."""
        try:
            return cls.NODES[name]["class"]
        except KeyError:
            raise KeyError(f"Node '{name}' not found") from None

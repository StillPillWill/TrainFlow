"""TrainFlow Self-Heal Engine — exception interception and context enrichment."""

import sys
import traceback
import logging
from typing import Optional, Dict, Any, Type, Callable
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)

TRAINFLOW_CACHE: Dict[str, Any] = {}


@dataclass
class AgentPayload:
    """Structured payload returned when an exception is intercepted."""

    status: str = "error"
    error_type: str = ""
    node_id: Optional[str] = None
    message: str = ""
    node_inputs: Dict[str, Any] = field(default_factory=dict)
    tensor_info: Dict[str, Any] = field(default_factory=dict)
    vram_state: Dict[str, Any] = field(default_factory=dict)
    suggested_fix: str = ""


class SelfHealEngine:
    """Intercepts exceptions during graph execution and enriches them with
    tensor shapes, VRAM state, and node context for downstream diagnosis."""

    def __init__(
        self,
        kernel_manager: Any = None,
        ws_broadcast: Optional[Callable[[Dict[str, Any]], None]] = None,
    ) -> None:
        self._kernel_manager = kernel_manager
        self._ws_broadcast = ws_broadcast
        self._node_registry: Dict[str, str] = {}

    def install_hook(self) -> None:
        """Install a custom sys.excepthook that delegates to _handle_exception.
        Must be called inside the kernel context."""
        original_hook = sys.excepthook

        def _hook(exc_type: Type[BaseException], exc_value: BaseException, exc_tb: Any) -> None:
            result = self._handle_exception(exc_type, exc_value, exc_tb)
            if result:
                logger.error("[self_heal] Enriched exception: %s", result)
            if original_hook is not None:
                original_hook(exc_type, exc_value, exc_tb)

        sys.excepthook = _hook

    def _handle_exception(
        self,
        exc_type: Type[BaseException],
        exc_value: BaseException,
        exc_tb: Optional[Any],
    ) -> Optional[Dict[str, Any]]:
        """Extract traceback info, identify the failing node, and return enriched context."""
        if exc_tb is None:
            return None

        frames = traceback.extract_tb(exc_tb)
        if not frames:
            return None

        last_frame = frames[-1]
        filename = last_frame.filename
        lineno = last_frame.lineno
        func_name = last_frame.name

        # Resolve node_id from registry or fall back to frame info
        node_id: Optional[str] = None
        node_type: Optional[str] = None
        for nid, ntype in self._node_registry.items():
            if nid in filename:
                node_id = nid
                node_type = ntype
                break

        if node_id is None:
            # Derive a synthetic node identifier from the failing frame
            node_id = f"{filename}:{func_name}:{lineno}"
            node_type = "unknown"

        context = self._enrich_context(exc_type, exc_value, node_id, node_type)

        # Build payload, broadcast, and return the dict
        payload = self._build_payload(context)
        self._broadcast(payload)
        return payload

    def _enrich_context(
        self,
        exc_type: Type[BaseException],
        exc_value: BaseException,
        node_id: str,
        node_type: str,
    ) -> Dict[str, Any]:
        """Gather tensor shapes, VRAM state, and node inputs from the cache."""
        tensor_info: Dict[str, Any] = {}
        vram_state: Dict[str, Any] = {}
        node_inputs: Dict[str, Any] = {}

        # Pull cached data for the failing node
        cached = TRAINFLOW_CACHE.get(node_id, {})
        if cached:
            node_inputs = cached.get("inputs", {})
            tensor_info = cached.get("tensor_info", {})

        # Try to capture VRAM state via torch.cuda
        try:
            import torch
            if torch.cuda.is_available():
                vram_state = {
                    "allocated_bytes": torch.cuda.memory_allocated(),
                    "reserved_bytes": torch.cuda.memory_reserved(),
                    "max_allocated_bytes": torch.cuda.max_memory_allocated(),
                }
                try:
                    vram_state["summary"] = torch.cuda.memory_summary()
                except Exception:
                    vram_state["summary"] = "unavailable"
        except ImportError:
            vram_state = {"error": "torch not available"}
        except Exception as exc:
            vram_state = {"error": str(exc)}

        return {
            "error_type": exc_type.__name__,
            "node_id": node_id,
            "node_type": node_type,
            "message": str(exc_value),
            "node_inputs": node_inputs,
            "tensor_info": tensor_info,
            "vram_state": vram_state,
        }

    def _build_payload(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Construct a structured AgentPayload dict from enriched context."""
        error_type = context.get("error_type", "")
        return {
            "status": "error",
            "error_type": error_type,
            "node_id": context.get("node_id"),
            "message": context.get("message", ""),
            "node_inputs": context.get("node_inputs", {}),
            "suggested_fix": self._get_suggested_fix(error_type, context),
        }

    def _broadcast(self, payload: Dict[str, Any]) -> None:
        """Emit the payload via WebSocket or log to stderr as fallback."""
        try:
            if self._ws_broadcast is not None:
                self._ws_broadcast(payload)
            else:
                import sys as _sys
                _sys.stderr.write(
                    f"[self_heal] WebSocket unavailable — payload logged to stderr: "
                    f"{payload}\n"
                )
        except Exception as exc:
            logger.warning("[self_heal] Broadcast failed: %s", exc)

    def _get_suggested_fix(self, error_type: str, context: Dict[str, Any]) -> str:
        """Map common error types to actionable fix suggestions."""
        message = context.get("message", "").lower()

        if error_type == "RuntimeError" and "shape" in message:
            return "Check tensor dimensions at node inputs"
        if error_type == "torch.cuda.OutOfMemoryError":
            return "Reduce batch size or enable gradient checkpointing"
        if error_type == "ValueError" and "mismatch" in message:
            return "Verify pin type compatibility between connected nodes"
        return "Inspect node inputs and verify configuration"

    def register_node(self, node_id: str, node_type: str) -> None:
        """Track an active node so exceptions can be attributed."""
        self._node_registry[node_id] = node_type

    def unregister_node(self, node_id: str) -> None:
        """Remove a node from tracking."""
        self._node_registry.pop(node_id, None)

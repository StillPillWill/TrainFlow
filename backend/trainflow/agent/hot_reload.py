"""Hot-reload watcher for agent-generated custom nodes."""

import importlib.util
import logging
import os
from pathlib import Path
from typing import Callable, Optional

from watchdog.events import FileSystemEventHandler
from watchdog.observers import Observer

from trainflow.nodes.base import TrainFlowNode
from trainflow.nodes.registry import NodeRegistry

logger = logging.getLogger(__name__)


class NodeFileEventHandler(FileSystemEventHandler):
    """Handles .py file events in the custom nodes directory."""

    def __init__(self, hot_reload: "NodeHotReload"):
        self._hot_reload = hot_reload

    def on_created(self, event):
        if event.is_directory or not event.src_path.endswith(".py"):
            return
        self._hot_reload._load_node_file(event.src_path)

    def on_modified(self, event):
        if event.is_directory or not event.src_path.endswith(".py"):
            return
        self._hot_reload._unload_node_file(event.src_path)
        self._hot_reload._load_node_file(event.src_path)

    def on_deleted(self, event):
        if event.is_directory or not event.src_path.endswith(".py"):
            return
        self._hot_reload._unload_node_file(event.src_path)


class NodeHotReload:
    """Watches a directory for .py files and hot-loads TrainFlowNode subclasses."""

    def __init__(
        self,
        custom_dir: str,
        registry: NodeRegistry,
        on_node_added: Optional[Callable[[str, dict], None]] = None,
    ):
        self._custom_dir = Path(custom_dir)
        self._registry = registry
        self._on_node_added = on_node_added
        self._observer: Optional[Observer] = None
        self._file_nodes: dict[str, list[str]] = {}

    def start(self):
        """Start the watchdog observer and scan existing files."""
        self._scan_existing()
        handler = NodeFileEventHandler(self)
        self._observer = Observer()
        self._observer.schedule(handler, str(self._custom_dir), recursive=False)
        self._observer.start()
        logger.info("Hot-reload started for %s", self._custom_dir)

    def stop(self):
        """Stop the watchdog observer cleanly."""
        if self._observer is not None:
            self._observer.stop()
            self._observer.join()
            self._observer = None
            logger.info("Hot-reload stopped")

    def _scan_existing(self):
        """Load all .py files already present in the custom directory."""
        for py_file in self._custom_dir.glob("*.py"):
            self._load_node_file(str(py_file))

    def _load_node_file(self, path: str):
        """Import a .py file and register any TrainFlowNode subclasses found."""
        try:
            abs_path = str(Path(path).resolve())
            module_name = Path(path).stem
            spec = importlib.util.spec_from_file_location(module_name, abs_path)
            if spec is None or spec.loader is None:
                return
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
        except Exception as e:
            logger.warning("Failed to load node from %s: %s", path, e)
            return

        node_names = []
        for attr_name in dir(module):
            obj = getattr(module, attr_name)
            if (
                isinstance(obj, type)
                and issubclass(obj, TrainFlowNode)
                and obj is not TrainFlowNode
            ):
                try:
                    self._registry.register(obj)
                    node_names.append(obj.__name__)
                    logger.info("Registered node: %s from %s", obj.__name__, path)
                    if self._on_node_added is not None:
                        schema = self._registry.get_schema(obj.__name__)
                        self._on_node_added(obj.__name__, schema)
                except Exception as e:
                    logger.warning("Failed to register %s: %s", obj.__name__, e)

        if node_names:
            self._file_nodes[abs_path] = node_names

    def _unload_node_file(self, path: str):
        """Unregister all nodes that were loaded from the given file."""
        abs_path = str(Path(path).resolve())
        node_names = self._file_nodes.pop(abs_path, [])
        for name in node_names:
            try:
                self._registry.unregister(name)
                logger.info("Unregistered node: %s", name)
            except Exception as e:
                logger.warning("Failed to unregister %s: %s", name, e)

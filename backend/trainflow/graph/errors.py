"""Custom exceptions for the graph compiler."""
class GraphCycleError(Exception):
    """Raised when a cycle is detected during topological sort."""
    def __init__(self, message: str = "Cycle detected in workflow graph"):
        self.message = message
        super().__init__(message)


class GraphDisconnectedWarning(UserWarning):
    """Warning emitted for nodes not connected to any link."""

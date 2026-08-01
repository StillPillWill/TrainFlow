"""TrainFlow graph validator — validates workflow graphs for correctness."""
from dataclasses import dataclass, field


@dataclass
class ValidationError:
    node_id: str
    message: str
    severity: str  # "error" | "warning"


@dataclass
class Pin:
    name: str
    type: str  # e.g. "float", "int", "string", "bool", "tensor"


@dataclass
class Node:
    id: str
    type: str
    inputs: list[Pin] = field(default_factory=list)
    outputs: list[Pin] = field(default_factory=list)
    max_inputs: int | None = None
    max_outputs: int | None = None


@dataclass
class Connection:
    source_node_id: str
    source_pin_index: int
    target_node_id: str
    target_pin_index: int


@dataclass
class Workflow:
    nodes: list[Node] = field(default_factory=list)
    connections: list[Connection] = field(default_factory=list)


class GraphValidator:
    """Validates a Workflow graph for type safety, cycles, and structure."""

    def validate(self, workflow: Workflow | dict) -> list[ValidationError]:
        """Validate a workflow graph. Accepts Workflow object or dict."""
        if isinstance(workflow, dict):
            workflow = self._dict_to_workflow(workflow)
        errors: list[ValidationError] = []
        errors.extend(self._check_node_existence(workflow))
        errors.extend(self._check_type_compatibility(workflow))
        errors.extend(self._check_slot_bounds(workflow))
        errors.extend(self._check_cycles(workflow))
        return errors

    def _check_node_existence(self, workflow: Workflow) -> list[ValidationError]:
        node_ids = {n.id for n in workflow.nodes}
        errors: list[ValidationError] = []
        for conn in workflow.connections:
            if conn.source_node_id not in node_ids:
                errors.append(ValidationError(
                    node_id=conn.source_node_id,
                    message=f"Source node '{conn.source_node_id}' does not exist",
                    severity="error",
                ))
            if conn.target_node_id not in node_ids:
                errors.append(ValidationError(
                    node_id=conn.target_node_id,
                    message=f"Target node '{conn.target_node_id}' does not exist",
                    severity="error",
                ))
        return errors

    def _check_type_compatibility(self, workflow: Workflow) -> list[ValidationError]:
        node_map = {n.id: n for n in workflow.nodes}
        errors: list[ValidationError] = []
        for conn in workflow.connections:
            src = node_map.get(conn.source_node_id)
            tgt = node_map.get(conn.target_node_id)
            if not src or not tgt:
                continue
            if conn.source_pin_index >= len(src.outputs):
                continue
            if conn.target_pin_index >= len(tgt.inputs):
                continue
            src_type = src.outputs[conn.source_pin_index].type
            tgt_type = tgt.inputs[conn.target_pin_index].type
            if src_type != tgt_type:
                errors.append(ValidationError(
                    node_id=conn.target_node_id,
                    message=(
                        f"Type mismatch: output '{src_type}' from node "
                        f"'{conn.source_node_id}' cannot connect to input "
                        f"'{tgt_type}' on node '{conn.target_node_id}'"
                    ),
                    severity="error",
                ))
        return errors

    def _check_slot_bounds(self, workflow: Workflow) -> list[ValidationError]:
        errors: list[ValidationError] = []
        for node in workflow.nodes:
            if node.max_inputs is not None:
                input_count = sum(
                    1 for c in workflow.connections if c.target_node_id == node.id
                )
                if input_count > node.max_inputs:
                    errors.append(ValidationError(
                        node_id=node.id,
                        message=(
                            f"Node has {input_count} inputs but max is "
                            f"{node.max_inputs}"
                        ),
                        severity="error",
                    ))
            if node.max_outputs is not None:
                output_count = sum(
                    1 for c in workflow.connections if c.source_node_id == node.id
                )
                if output_count > node.max_outputs:
                    errors.append(ValidationError(
                        node_id=node.id,
                        message=(
                            f"Node has {output_count} outputs but max is "
                            f"{node.max_outputs}"
                        ),
                        severity="error",
                    ))
        return errors

    def _check_cycles(self, workflow: Workflow) -> list[ValidationError]:
        adj: dict[str, list[str]] = {}
        for node in workflow.nodes:
            adj[node.id] = []
        for conn in workflow.connections:
            if conn.source_node_id in adj:
                adj[conn.source_node_id].append(conn.target_node_id)

        WHITE, GRAY, BLACK = 0, 1, 2
        color: dict[str, int] = {n.id: WHITE for n in workflow.nodes}
        parent: dict[str, str | None] = {n.id: None for n in workflow.nodes}
        errors: list[ValidationError] = []

        def dfs(node_id: str) -> None:
            color[node_id] = GRAY
            for neighbor in adj.get(node_id, []):
                if neighbor not in color:
                    continue
                if color[neighbor] == GRAY:
                    cycle_path = self._reconstruct_cycle(parent, neighbor, node_id)
                    errors.append(ValidationError(
                        node_id=node_id,
                        message=f"Cycle detected: {' -> '.join(cycle_path)}",
                        severity="error",
                    ))
                elif color[neighbor] == WHITE:
                    parent[neighbor] = node_id
                    dfs(neighbor)
            color[node_id] = BLACK

        for node_id, c in color.items():
            if c == WHITE:
                dfs(node_id)

        return errors

    @staticmethod
    def _reconstruct_cycle(
        parent: dict[str, str | None], start: str, end: str
    ) -> list[str]:
        path = [end]
        current = end
        while current != start:
            current = parent[current] or start
            path.append(current)
        path.reverse()
        return path

    @staticmethod
    def _dict_to_workflow(data: dict) -> Workflow:
        """Convert a dict representation to a Workflow object."""
        nodes = []
        for n in data.get("nodes", []):
            inputs = [Pin(name=p.get("name", ""), type=p.get("type", "")) for p in n.get("inputs", [])]
            outputs = [Pin(name=p.get("name", ""), type=p.get("type", "")) for p in n.get("outputs", [])]
            nodes.append(Node(
                id=n.get("id", ""),
                type=n.get("type", ""),
                inputs=inputs,
                outputs=outputs,
                max_inputs=n.get("max_inputs"),
                max_outputs=n.get("max_outputs"),
            ))
        connections = []
        for c in data.get("connections", data.get("edges", [])):
            connections.append(Connection(
                source_node_id=c.get("source", c.get("source_node_id", "")),
                source_pin_index=c.get("source_pin_index", c.get("sourcePort", 0)),
                target_node_id=c.get("target", c.get("target_node_id", "")),
                target_pin_index=c.get("target_pin_index", c.get("targetPort", 0)),
            ))
        return Workflow(nodes=nodes, connections=connections)

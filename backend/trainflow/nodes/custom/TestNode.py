"""Custom node: TestNode"""
from trainflow.nodes.base import TrainFlowNode


class TestNode(TrainFlowNode):
    NODE_NAME = "TestNode"
    CATEGORY = "Custom"
    INPUT_TYPES = {"input_data": "Tensor"}
    RETURN_TYPES = ("Tensor",)
    RETURN_NAMES = ("output_data",)
    FUNCTION = "run"

    def __init__(self):
        super().__init__()
        self.input_data = 'Tensor'


    def run(self, **kwargs):
        """Execute the node logic."""
        # TODO: Implement node logic
        return ("kwargs.get('output_data')",)

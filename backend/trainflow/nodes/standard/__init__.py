from .data_loader import DataLoaderNode
from .pytorch_module import PyTorchModuleNode
from .optimizer import OptimizerNode
from .loss_function import LossFunctionNode
from .training_loop import TrainingLoopNode

__all__ = [
    "DataLoaderNode",
    "PyTorchModuleNode",
    "OptimizerNode",
    "LossFunctionNode",
    "TrainingLoopNode",
]

NODE_CLASSES = {
    "DataLoaderNode": DataLoaderNode,
    "PyTorchModuleNode": PyTorchModuleNode,
    "OptimizerNode": OptimizerNode,
    "LossFunctionNode": LossFunctionNode,
    "TrainingLoopNode": TrainingLoopNode,
}

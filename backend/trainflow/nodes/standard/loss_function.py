"""Loss function node for TrainFlow."""
import torch.nn as nn


class LossFunctionNode:
    """ComfyUI-compatible node that creates a PyTorch loss function."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "optional": {
                "loss_type": ("STRING", {"default": "cross_entropy"}),
            }
        }

    RETURN_TYPES = ("LOSS",)
    RETURN_NAMES = ("loss",)
    FUNCTION = "create"
    CATEGORY = "Training/Loss"

    LOSS_MAP = {
        "cross_entropy": nn.CrossEntropyLoss,
        "mse": nn.MSELoss,
        "l1": nn.L1Loss,
        "bce": nn.BCEWithLogitsLoss,
    }

    def create(self, loss_type="cross_entropy"):
        loss_type = loss_type.strip().lower()
        if loss_type not in self.LOSS_MAP:
            raise ValueError(
                f"Unknown loss type '{loss_type}'. "
                f"Available: {list(self.LOSS_MAP.keys())}"
            )
        loss_fn = self.LOSS_MAP[loss_type]()
        return (loss_fn,)

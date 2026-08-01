"""OptimizerNode — ComfyUI-compatible node that creates an AdamW optimizer."""

import torch
import torch.optim


class OptimizerNode:
    """Creates an AdamW optimizer for a given model."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "model": ("MODEL",),
            },
            "optional": {
                "lr": ("FLOAT", {
                    "default": 0.001,
                    "min": 1e-6,
                    "max": 1.0,
                    "step": 0.0001,
                }),
                "weight_decay": ("FLOAT", {
                    "default": 0.01,
                    "min": 0.0,
                    "max": 1.0,
                    "step": 0.001,
                }),
            },
        }

    RETURN_TYPES = ("OPTIMIZER",)
    RETURN_NAMES = ("optimizer",)
    FUNCTION = "create"
    CATEGORY = "Training/Optimizers"

    def create(self, model, lr=0.001, weight_decay=0.01):
        optimizer = torch.optim.AdamW(
            model.parameters(),
            lr=lr,
            weight_decay=weight_decay,
        )
        return (optimizer,)

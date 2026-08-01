"""PyTorch module node for TrainFlow.

ComfyUI-compatible node that wraps a PyTorch model and moves it
to the specified device.
"""
import torch


class PyTorchModuleNode:
    """ComfyUI-compatible node that wraps a PyTorch model and moves it to a device."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "model": ("MODEL",),
            },
            "optional": {
                "device": ("STRING", {"default": "cpu"}),
            },
        }

    RETURN_TYPES = ("MODEL",)
    RETURN_NAMES = ("model",)
    FUNCTION = "wrap"
    CATEGORY = "Architectures"

    def wrap(self, model: torch.nn.Module, device: str = "cpu") -> tuple:
        """Move the model to the target device and return it.

        Args:
            model: A PyTorch model to wrap.
            device: Target device string (e.g. "cpu", "cuda", "cuda:0").

        Returns:
            Tuple containing the relocated model.
        """
        model.to(device)
        return (model,)

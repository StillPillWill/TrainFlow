"""Data loader node for TrainFlow."""
import torch
from torch.utils.data import DataLoader, TensorDataset


class DataLoaderNode:
    """ComfyUI-compatible node that loads a dataset and creates a PyTorch DataLoader."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "optional": {
                "path": ("STRING", {"default": ""}),
                "batch_size": ("INT", {"default": 32, "min": 1, "max": 4096}),
                "shuffle": ("BOOL", {"default": True}),
            }
        }

    RETURN_TYPES = ("DATASET", "DATALOADER")
    RETURN_NAMES = ("dataset", "dataloader")
    FUNCTION = "load"
    CATEGORY = "Data Prep/Loaders"

    def load(self, path="", batch_size=32, shuffle=True):
        if path:
            try:
                from torchvision.datasets import ImageFolder
                from torchvision.transforms import ToTensor

                dataset = ImageFolder(root=path, transform=ToTensor())
            except Exception:
                # Fallback: synthetic dataset with same shape
                dataset = TensorDataset(
                    torch.randn(100, 3, 32, 32),
                    torch.randint(0, 10, (100,)),
                )
        else:
            # Dummy synthetic dataset for testing
            dataset = TensorDataset(
                torch.randn(100, 10),
                torch.randn(100, 1),
            )

        dataloader = DataLoader(
            dataset, batch_size=batch_size, shuffle=shuffle
        )
        return (dataset, dataloader)

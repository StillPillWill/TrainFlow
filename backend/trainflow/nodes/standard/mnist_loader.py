"""MNIST dataset loader node for TrainFlow."""
import torch
from torch.utils.data import DataLoader, TensorDataset


class MNISTLoaderNode:
    """Load the MNIST dataset using torchvision."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "optional": {
                "batch_size": ("INT", {"default": 64, "min": 1, "max": 4096}),
                "shuffle": ("BOOL", {"default": True}),
                "data_dir": ("STRING", {"default": "./data"}),
            }
        }

    RETURN_TYPES = ("DATASET", "DATALOADER", "DATALOADER")
    RETURN_NAMES = ("dataset", "train_loader", "test_loader")
    FUNCTION = "load"
    CATEGORY = "Data/Loaders"

    def load(self, batch_size=64, shuffle=True, data_dir="./data"):
        """Load MNIST dataset and create DataLoaders."""
        try:
            from torchvision import datasets, transforms
            transform = transforms.Compose([
                transforms.ToTensor(),
                transforms.Normalize((0.1307,), (0.3081,)),
                transforms.Lambda(lambda x: x.view(-1)),  # Flatten 28x28 to 784
            ])

            train_dataset = datasets.MNIST(
                root=data_dir, train=True, download=True, transform=transform
            )
            test_dataset = datasets.MNIST(
                root=data_dir, train=False, download=True, transform=transform
            )

            train_loader = DataLoader(
                train_dataset, batch_size=batch_size, shuffle=shuffle
            )
            test_loader = DataLoader(
                test_dataset, batch_size=batch_size, shuffle=False
            )

            print(f"[MNIST] Loaded {len(train_dataset)} train, {len(test_dataset)} test samples")
            print(f"[MNIST] Batch size: {batch_size}, Batches: {len(train_loader)}")

            return (train_dataset, train_loader, test_loader)
        except ImportError:
            raise ImportError("torchvision is required for MNISTLoaderNode. Install with: pip install torchvision")
        except Exception as e:
            raise RuntimeError(f"Failed to load MNIST: {e}")

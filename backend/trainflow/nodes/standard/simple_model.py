"""Simple model creation node for TrainFlow."""
import torch
import torch.nn as nn


class SimpleModelNode:
    """Create a simple neural network model for classification or regression."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {},
            "optional": {
                "input_size": ("INT", {"default": 784, "min": 1, "max": 65536}),
                "hidden_size": ("INT", {"default": 128, "min": 1, "max": 8192}),
                "output_size": ("INT", {"default": 10, "min": 1, "max": 8192}),
                "num_layers": ("INT", {"default": 2, "min": 1, "max": 20}),
                "dropout": ("FLOAT", {"default": 0.2, "min": 0.0, "max": 1.0, "step": 0.05}),
                "activation": ("STRING", {"default": "relu"}),
                "task": ("STRING", {"default": "classification"}),
            }
        }

    RETURN_TYPES = ("MODEL",)
    RETURN_NAMES = ("model",)
    FUNCTION = "create"
    CATEGORY = "Architectures"

    def create(self, input_size=784, hidden_size=128, output_size=10,
               num_layers=2, dropout=0.2, activation="relu", task="classification"):
        """Create a simple feedforward neural network."""
        # Build activation function
        activations = {
            "relu": nn.ReLU,
            "gelu": nn.GELU,
            "silu": nn.SiLU,
            "tanh": nn.Tanh,
            "leaky_relu": nn.LeakyReLU,
        }
        act_cls = activations.get(activation.lower(), nn.ReLU)

        # Build layers
        layers = []
        prev_size = input_size
        for i in range(num_layers - 1):
            layers.append(nn.Linear(prev_size, hidden_size))
            layers.append(nn.BatchNorm1d(hidden_size))
            layers.append(act_cls())
            layers.append(nn.Dropout(dropout))
            prev_size = hidden_size

        # Output layer
        if task.lower() == "classification":
            layers.append(nn.Linear(prev_size, output_size))
        else:
            layers.append(nn.Linear(prev_size, 1))

        model = nn.Sequential(*layers)

        # Initialize weights
        for m in model.modules():
            if isinstance(m, nn.Linear):
                nn.init.kaiming_normal_(m.weight, nonlinearity='relu')
                if m.bias is not None:
                    nn.init.zeros_(m.bias)

        param_count = sum(p.numel() for p in model.parameters())
        print(f"[Model] Created {task} model: {input_size}→{hidden_size}→{output_size}")
        print(f"[Model] Parameters: {param_count:,} ({param_count * 4 / 1024:.1f} KB)")

        return (model,)

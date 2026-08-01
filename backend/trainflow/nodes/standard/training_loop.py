"""Training loop node for TrainFlow."""
import torch


class TrainingLoopNode:
    """ComfyUI-compatible node that runs a standard PyTorch training loop."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "model": ("MODEL",),
                "optimizer": ("OPTIMIZER",),
                "loss": ("LOSS",),
                "dataloader": ("DATALOADER",),
            },
            "optional": {
                "epochs": ("INT", {"default": 10, "min": 1, "max": 10000}),
            },
        }

    RETURN_TYPES = ("METRICS",)
    RETURN_NAMES = ("metrics",)
    FUNCTION = "run"
    CATEGORY = "Training/Loops"

    def run(self, model, optimizer, loss, dataloader, epochs=10):
        """Execute a standard training loop.

        Args:
            model: PyTorch model to train.
            optimizer: PyTorch optimizer.
            loss: Loss function.
            dataloader: Training data loader.
            epochs: Number of training epochs.

        Returns:
            Tuple containing training metrics dict.
        """
        model.train()
        history = {"losses": [], "epochs": []}

        for epoch in range(epochs):
            total_loss = 0.0
            n_batches = 0
            for batch in dataloader:
                inputs, targets = batch[0], batch[-1]
                optimizer.zero_grad()
                outputs = model(inputs)
                loss_val = loss(outputs, targets)
                loss_val.backward()
                optimizer.step()
                total_loss += loss_val.item()
                n_batches += 1

            avg_loss = total_loss / max(n_batches, 1)
            history["losses"].append(avg_loss)
            history["epochs"].append(epoch + 1)
            print(f"Epoch {epoch + 1}/{epochs} — loss: {avg_loss:.4f}")

        return (history,)

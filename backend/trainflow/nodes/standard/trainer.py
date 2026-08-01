"""Trainer node — complete training loop with metrics reporting for TrainFlow."""
import torch
import time


class TrainerNode:
    """Run a complete training loop with logging and metrics."""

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
                "epochs": ("INT", {"default": 5, "min": 1, "max": 10000}),
                "log_every": ("INT", {"default": 100, "min": 1, "max": 10000}),
                "device": ("STRING", {"default": "cpu"}),
                "test_dataloader": ("DATALOADER",),
            },
        }

    RETURN_TYPES = ("METRICS", "MODEL")
    RETURN_NAMES = ("metrics", "trained_model")
    FUNCTION = "train"
    CATEGORY = "Training/Loops"

    def train(self, model, optimizer, loss, dataloader, epochs=5,
              log_every=100, device="cpu", test_dataloader=None):
        """Execute a training loop with metrics."""
        model.to(device)
        model.train()

        history = {
            "losses": [],
            "train_acc": [],
            "test_acc": [],
            "epochs": [],
            "steps": [],
        }

        start_time = time.time()

        for epoch in range(epochs):
            epoch_start = time.time()
            total_loss = 0.0
            correct = 0
            total = 0
            n_batches = 0

            for batch_idx, batch in enumerate(dataloader):
                inputs, targets = batch[0].to(device), batch[1].to(device)

                optimizer.zero_grad()
                outputs = model(inputs)
                loss_val = loss(outputs, targets)
                loss_val.backward()
                optimizer.step()

                total_loss += loss_val.item()
                n_batches += 1

                # Accuracy for classification (only for 2D+ outputs with >1 class)
                if outputs.dim() >= 2 and outputs.shape[1] > 1:
                    pred = outputs.argmax(dim=1, keepdim=True)
                    correct += pred.eq(targets.view_as(pred)).sum().item()
                    total += targets.size(0)

                if (batch_idx + 1) % log_every == 0:
                    avg_loss = total_loss / n_batches
                    acc = correct / max(total, 1) * 100
                    print(f"  Epoch {epoch+1}/{epochs} [{batch_idx+1}/{len(dataloader)}] "
                          f"Loss: {avg_loss:.4f}, Acc: {acc:.1f}%")

            avg_loss = total_loss / max(n_batches, 1)
            train_acc = correct / max(total, 1) * 100
            epoch_time = time.time() - epoch_start

            history["losses"].append(avg_loss)
            history["train_acc"].append(train_acc)
            history["epochs"].append(epoch + 1)
            history["steps"].append(n_batches)

            # Test evaluation if test_dataloader provided
            test_acc = None
            if test_dataloader is not None:
                test_acc = self._evaluate(model, test_dataloader, loss, device)
                history["test_acc"].append(test_acc)
                print(f"Epoch {epoch+1}/{epochs} — Loss: {avg_loss:.4f}, "
                      f"Train Acc: {train_acc:.1f}%, Test Acc: {test_acc:.1f}%, "
                      f"Time: {epoch_time:.1f}s")
            else:
                history["test_acc"].append(0.0)
                print(f"Epoch {epoch+1}/{epochs} — Loss: {avg_loss:.4f}, "
                      f"Train Acc: {train_acc:.1f}%, Time: {epoch_time:.1f}s")

        total_time = time.time() - start_time
        print(f"\n[Trainer] Training complete in {total_time:.1f}s")
        print(f"[Trainer] Final loss: {history['losses'][-1]:.4f}")
        if history["train_acc"]:
            print(f"[Trainer] Final train accuracy: {history['train_acc'][-1]:.1f}%")
        if history["test_acc"] and history["test_acc"][-1] > 0:
            print(f"[Trainer] Final test accuracy: {history['test_acc'][-1]:.1f}%")

        return (history, model)

    def _evaluate(self, model, dataloader, loss_fn, device):
        """Evaluate model accuracy on a dataset."""
        model.eval()
        correct = 0
        total = 0
        with torch.no_grad():
            for batch in dataloader:
                inputs, targets = batch[0].to(device), batch[1].to(device)
                outputs = model(inputs)
                if outputs.dim() >= 2 and outputs.shape[1] > 1:
                    pred = outputs.argmax(dim=1, keepdim=True)
                    correct += pred.eq(targets.view_as(pred)).sum().item()
                    total += targets.size(0)
        model.train()
        return correct / max(total, 1) * 100

"""Generate a dummy model weights file for testing the application."""
import torch
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.model import HybridCNNTransformer


def generate_dummy_model():
    model = HybridCNNTransformer(num_channels=7, num_classes=3)
    
    output_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "models", "bearing_sense_cnn_transformer_best.pth"
    )
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    torch.save(model.state_dict(), output_path)
    print(f"Generated dummy model: {output_path}")
    print(f"Parameters: {sum(p.numel() for p in model.parameters()):,}")


if __name__ == "__main__":
    generate_dummy_model()

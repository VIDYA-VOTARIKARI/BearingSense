import torch

MODEL_PATH = "models/bearing_sense_cnn_transformer_best.pth"

print("Loading checkpoint...")

checkpoint = torch.load(
    MODEL_PATH,
    map_location="cpu",
    weights_only=False
)

state_dict = checkpoint["model_state_dict"]

print("\nCheckpoint information:")
print("Epoch:", checkpoint.get("epoch"))
print("Validation loss:", checkpoint.get("val_loss"))
print("Validation accuracy:", checkpoint.get("val_accuracy"))
print("Classes:", checkpoint.get("class_names"))

print("\nModel parameter shapes:\n")

for name, tensor in state_dict.items():
    print(f"{name:55s} {tuple(tensor.shape)}")
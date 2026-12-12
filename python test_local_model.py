import numpy as np
import torch

from backend.model import load_model

MODEL_PATH = "models/bearing_sense_cnn_transformer_best.pth"
SAMPLE_PATH = "data/sample/0Nm_BPFI_03/windows.npy"

print("Loading model...")

model = load_model(MODEL_PATH, "cpu")
model.eval()

print("Loading sample...")

data = np.load(SAMPLE_PATH)

print("Sample shape:", data.shape)

# These downloaded training windows are already normalized.
# Do NOT preprocess or normalize them again for this test.

window = data[0]

print("Window shape:", window.shape)

# Saved window is (4096, 7)
# Model expects (batch, 7, 4096)
window = window.T

x = torch.tensor(window, dtype=torch.float32).unsqueeze(0)

print("Model input shape:", x.shape)

with torch.no_grad():
    output = model(x)
    probabilities = torch.softmax(output, dim=1)[0]

classes = ["Normal", "BPFI", "BPFO"]

print("\nPrediction probabilities:")

for name, probability in zip(classes, probabilities):
    print(f"{name}: {probability.item() * 100:.2f}%")

prediction = classes[torch.argmax(probabilities).item()]

print("\nPredicted class:", prediction)
import numpy as np
import torch
from backend.model import load_model

MODEL_PATH = "models/bearing_sense_cnn_transformer_best.pth"

SAMPLES = {
    "0Nm_BPFI_03": "data/sample/0Nm_BPFI_03/windows.npy",
    "0Nm_BPFO_03": "data/sample/0Nm_BPFO_03/windows.npy",
    "0Nm_Normal": "data/sample/0Nm_Normal/windows.npy",
}

CLASSES = ["Normal", "BPFI", "BPFO"]

EXPECTED = {
    "0Nm_BPFI_03": "BPFI",
    "0Nm_BPFO_03": "BPFO",
    "0Nm_Normal": "Normal",
}


print("Loading model...")
model = load_model(MODEL_PATH, "cpu")
model.eval()

print("\nModel loaded successfully.")
print("=" * 70)


for experiment, sample_path in SAMPLES.items():

    print(f"\nTesting: {experiment}")

    data = np.load(sample_path)

    print("Sample shape:", data.shape)

    # Convert (N, 4096, 7) -> (N, 7, 4096)
    if data.ndim == 3 and data.shape[1:] == (4096, 7):
        data = np.transpose(data, (0, 2, 1))

    elif data.ndim == 3 and data.shape[1:] == (7, 4096):
        pass

    else:
        raise ValueError(
            f"Unexpected data shape: {data.shape}"
        )

    print("Model-ready shape:", data.shape)

    predictions = []

    batch_size = 64

    for start in range(0, len(data), batch_size):

        batch = torch.tensor(
            data[start:start + batch_size],
            dtype=torch.float32
        )

        with torch.no_grad():
            output = model(batch)
            predicted_indices = torch.argmax(
                output,
                dim=1
            ).cpu().numpy()

        predictions.extend(predicted_indices)

    predictions = np.array(predictions)

    predicted_names = [
        CLASSES[i]
        for i in predictions
    ]

    expected_class = EXPECTED[experiment]

    expected_index = CLASSES.index(expected_class)

    correct = np.sum(predictions == expected_index)
    total = len(predictions)

    accuracy = correct / total * 100

    print("\nExpected:", expected_class)
    print("Total windows:", total)
    print("Correct:", correct)
    print("Incorrect:", total - correct)
    print(f"Accuracy: {accuracy:.2f}%")

    print("\nPrediction distribution:")

    for class_name in CLASSES:

        class_index = CLASSES.index(class_name)

        count = np.sum(predictions == class_index)

        percentage = count / total * 100

        print(
            f"  {class_name:7s}: "
            f"{count:5d} "
            f"({percentage:.2f}%)"
        )

    print("-" * 70)


print("\nAll window-level tests completed.")
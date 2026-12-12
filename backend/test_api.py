import requests
import numpy as np

API_URL = "http://127.0.0.1:8000/predict"

DATA_PATH = "data/sample/0Nm_BPFI_03/windows.npy"

# Load processed BearingSense windows
windows = np.load(DATA_PATH)

print("Loaded data shape:", windows.shape)

# Dataset format:
# (num_windows, 4096, 7)
# API expects:
# (7, 4096)

window = windows[0].T

print("Sending window shape:", window.shape)

payload = {
    "window": window.tolist()
}

response = requests.post(API_URL, json=payload)

print("\nHTTP Status:", response.status_code)

if response.ok:
    print("\nPrediction Result:")
    print(response.json())
else:
    print("\nAPI Error:")
    print(response.text)
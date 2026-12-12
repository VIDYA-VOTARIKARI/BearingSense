import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
DATA_DIR = BASE_DIR / "data"

BACKEND_HOST = os.getenv("BACKEND_HOST", "0.0.0.0")
BACKEND_PORT = int(os.getenv("BACKEND_PORT", "8000"))
MODEL_PATH = MODELS_DIR / os.getenv("MODEL_PATH", "bearing_sense_cnn_transformer_best.pth")
CONFIG_PATH = MODELS_DIR / os.getenv("CONFIG_PATH", "model1_preprocessing_config.json")

WINDOW_SIZE = 4096
STRIDE = 2048
SAMPLING_RATE = 25600
NUM_CHANNELS = 7

CLASS_MAP = {0: "Normal", 1: "BPFI", 2: "BPFO"}
CLASS_NAMES = ["Normal", "BPFI", "BPFO"]

CHANNEL_NAMES = [
    "Vibration 1", "Vibration 2", "Vibration 3", "Vibration 4",
    "Temperature A", "Temperature B", "Motor Current"
]

MAINTENANCE_RECOMMENDATIONS = {
    "Normal": {
        "health_status": "Healthy",
        "severity": "Low",
        "fault": "No bearing fault detected",
        "recommendation": "Continue normal operation and routine condition monitoring."
    },
    "BPFI": {
        "health_status": "Fault Detected",
        "severity": "High",
        "fault": "Inner race bearing fault detected",
        "recommendation": "Inspect the bearing inner race and plan bearing replacement or maintenance."
    },
    "BPFO": {
        "health_status": "Fault Detected",
        "severity": "High",
        "fault": "Outer race bearing fault detected",
        "recommendation": "Inspect the bearing outer race and plan bearing replacement or maintenance."
    },
    "Uncertain": {
        "health_status": "Uncertain",
        "severity": "Unknown",
        "fault": "Prediction uncertain",
        "recommendation": "Prediction is uncertain. Collect additional sensor data and perform further inspection before maintenance action."
    }
}

import numpy as np
import torch

from backend.model import load_model
from backend.preprocessing import (
    preprocess_window,
    normalize_window,
    load_preprocessing_config,
)
from backend.maintenance import get_maintenance_recommendation
from backend.config import CLASS_MAP, CLASS_NAMES



class InferenceEngine:

    def __init__(
        self,
        model_path,
        config_path,
        device="cpu"
    ):
        self.device = device

        self.model = load_model(
            model_path,
            device
        )

        self.config = load_preprocessing_config(
            config_path
        )

        self.model_loaded = True

    def _run_model(self, window):

        window = np.asarray(
            window,
            dtype=np.float32
        )

        if window.shape != (7, 4096):
            raise ValueError(
                f"Expected (7, 4096), got {window.shape}"
            )

        input_tensor = torch.tensor(
            window,
            dtype=torch.float32
        ).unsqueeze(0).to(self.device)

        with torch.no_grad():

            output = self.model(
                input_tensor
            )

            probabilities = torch.softmax(
                output,
                dim=1
            )[0]

        prediction_idx = int(
            torch.argmax(probabilities).item()
        )

        prediction = CLASS_MAP[
            prediction_idx
        ]

        confidence = float(
            probabilities[prediction_idx].item()
        )

        probs = {
            CLASS_NAMES[i]:
            round(float(probabilities[i]), 4)
            for i in range(len(CLASS_NAMES))
        }

        recommendation = (
            get_maintenance_recommendation(
                prediction,
                confidence
            )
        )

        return {
            "prediction": prediction,
            "confidence": round(
                confidence,
                4
            ),
            "probabilities": probs,
            **recommendation
        }

    def predict_raw(self, window):

        processed = preprocess_window(
            window,
            self.config
        )

        normalized = normalize_window(
            processed,
            self.config
        )

        return self._run_model(
            normalized
        )

    def predict_model_ready(self, window):

        return self._run_model(
            window
        )
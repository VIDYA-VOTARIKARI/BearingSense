import json
import numpy as np
from scipy.signal import butter, filtfilt


def load_preprocessing_config(config_path):
    with open(config_path, 'r') as f:
        config = json.load(f)
    return config


def get_normalization_parameters(config):
    if "normalization" in config:
        channel_names = config.get("channels") or [
            "Vibration 1",
            "Vibration 2",
            "Vibration 3",
            "Vibration 4",
            "Temperature A",
            "Temperature B",
            "Motor Current",
        ]
        normalization = config["normalization"]
        means = [normalization[name]["mean"] for name in channel_names]
        stds = [normalization[name]["std"] for name in channel_names]
        return np.asarray(means, dtype=np.float32), np.asarray(stds, dtype=np.float32)

    return (
        np.asarray(config["mean"], dtype=np.float32),
        np.asarray(config["std"], dtype=np.float32),
    )


def apply_butterworth_filter(signal, order=4, cutoff=5, fs=25600):
    nyquist = fs / 2
    normal_cutoff = cutoff / nyquist
    b, a = butter(order, normal_cutoff, btype='low', analog=False)
    return filtfilt(b, a, signal)


def preprocess_window(window, config):
    window = np.array(window, dtype=np.float32)

    if window.ndim != 2 or window.shape != (7, 4096):
        raise ValueError(f"Invalid shape: {window.shape}. Expected (7, 4096)")

    processed = np.zeros_like(window)

    for i in range(4):
        processed[i] = window[i] - np.mean(window[i])

    for i in range(4, 6):
        processed[i] = apply_butterworth_filter(window[i], order=4, cutoff=5, fs=25600)

    processed[6] = window[6] - np.mean(window[6])

    return processed


def normalize_window(window, config):
    mean, std = get_normalization_parameters(config)
    mean = mean.reshape(-1, 1)
    std = std.reshape(-1, 1)
    std = np.where(std == 0, 1, std)
    return (window - mean) / std

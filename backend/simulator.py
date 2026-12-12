import os
import threading

import numpy as np

from backend.config import DATA_DIR


class BearingSimulator:
    """
    BearingSense simulated live sensor stream.

    Uses already processed/model-ready dataset windows.

    Channels:
        0 - Vibration 1
        1 - Vibration 2
        2 - Vibration 3
        3 - Vibration 4
        4 - Temperature A
        5 - Temperature B
        6 - Motor Current
    """

    def __init__(self, data_root=None):

        self.data_root = str(data_root or DATA_DIR / "sample")
        self._lock = threading.Lock()

        # Representative simulation sequence.
        self.sequence = [
            ("0Nm_Normal", 100),
            ("0Nm_Normal", 500),
            ("0Nm_Normal", 1000),

            ("0Nm_BPFI_03", 0),

            ("0Nm_Normal", 1500),
            ("0Nm_BPFO_03", 0),

            ("0Nm_Normal", 2000),
        ]

        self.current_index = 0
        self.current_indices = {}

        self.windows = {}

        self._load_data()
        self.current_indices = {name: 0 for name in self.windows}

    def _load_data(self):

        experiments = {
            "0Nm_Normal": 3749,
            "0Nm_BPFI_03": 749,
            "0Nm_BPFO_03": 749,
        }

        for experiment, expected_count in experiments.items():

            path = os.path.join(
                self.data_root,
                experiment,
                "windows.npy"
            )

            if not os.path.exists(path):
                raise FileNotFoundError(
                    f"Simulator data not found: {path}"
                )

            data = np.load(path)

            if data.ndim != 3:
                raise ValueError(
                    f"Expected 3D array for {experiment}, "
                    f"got {data.shape}"
                )

            if data.shape[1:] != (4096, 7):
                raise ValueError(
                    f"Expected ({data.shape[0]}, 4096, 7), "
                    f"got {data.shape}"
                )

            if data.shape[0] != expected_count:
                raise ValueError(
                    f"Unexpected number of windows for "
                    f"{experiment}: {data.shape[0]}"
                )

            self.windows[experiment] = data.astype(np.float32)

        print("BearingSense simulator loaded:")

        for name, data in self.windows.items():
            print(f"  {name}: {data.shape}")

    def next_window(self, experiment_name=None):

        with self._lock:
            if experiment_name:
                if experiment_name not in self.windows:
                    raise ValueError(f"Unknown experiment: {experiment_name}")
                experiment = experiment_name
                window_index = self.current_indices.get(experiment, 0)
                self.current_indices[experiment] = (
                    window_index + 1
                ) % len(self.windows[experiment])
            else:
                experiment, window_index = self.sequence[
                    self.current_index
                ]

                self.current_index += 1

                if self.current_index >= len(self.sequence):
                    self.current_index = 0

            window = self.windows[experiment][window_index]
            total_windows = len(self.windows[experiment])

            result = {
                "experiment_name": experiment,
                "window_index": window_index,
                "total_windows": total_windows,
                "window": window.T.tolist()
            }

        return result

    def reset(self):

        with self._lock:
            self.current_index = 0
            self.current_indices = {name: 0 for name in self.windows}
            experiment, window_index = self.sequence[0]
            total_windows = len(self.windows[experiment])

        return {
            "status": "reset",
            "experiment": experiment,
            "window_index": window_index,
            "total_windows": total_windows
        }
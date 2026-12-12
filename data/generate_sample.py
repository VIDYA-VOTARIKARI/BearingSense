import numpy as np
from pathlib import Path


def generate_sample_data():
    sample_dir = Path(__file__).parent / "sample"
    sample_dir.mkdir(parents=True, exist_ok=True)

    experiments = [
        ("0Nm_Normal", "Normal", 200),
        ("0Nm_BPFI_03", "BPFI", 200),
        ("0Nm_BPFO_03", "BPFO", 200),
    ]

    for name, label, num_windows in experiments:
        exp_dir = sample_dir / name
        exp_dir.mkdir(parents=True, exist_ok=True)

        windows = np.random.randn(num_windows, 7, 4096).astype(np.float32) * 0.1

        t = np.linspace(0, 2 * np.pi, 4096)

        if label == "Normal":
            windows[:, :4, :] += np.sin(t * 5) * 0.05
            windows[:, 4:6, :] = np.cumsum(windows[:, 4:6, :], axis=2) * 0.01 + 25
            windows[:, 6, :] = np.sin(t * 2) * 0.1 + 0.5
        elif label == "BPFI":
            bpfi_freq = 5.4 * 25600 / 4096
            windows[:, :4, :] += np.sin(t * bpfi_freq) * 0.8
            windows[:, :4, :] += np.random.randn(num_windows, 4, 4096) * 0.3
            windows[:, 4:6, :] = np.cumsum(windows[:, 4:6, :], axis=2) * 0.01 + 35
            windows[:, 6, :] = np.sin(t * 2) * 0.15 + 0.55
        elif label == "BPFO":
            bpfo_freq = 3.6 * 25600 / 4096
            windows[:, :4, :] += np.cos(t * bpfo_freq) * 0.6
            windows[:, :4, :] += np.random.randn(num_windows, 4, 4096) * 0.25
            windows[:, 4:6, :] = np.cumsum(windows[:, 4:6, :], axis=2) * 0.01 + 32
            windows[:, 6, :] = np.sin(t * 2) * 0.12 + 0.52

        np.save(exp_dir / "windows.npy", windows)
        print(f"Generated {name}: {num_windows} windows")


if __name__ == "__main__":
    generate_sample_data()

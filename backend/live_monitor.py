import time
from datetime import datetime

import numpy as np

from backend.simulator import BearingSimulator
from backend.inference import InferenceEngine
from backend.config import MODEL_PATH, CONFIG_PATH
from backend.preprocessing import get_normalization_parameters
from backend.database import save_prediction, save_sensor_reading


def calculate_sensor_summary(window, config):
    """
    Convert model-ready normalized data back to approximate
    sensor units and calculate representative values.

    window shape:
        (7, 4096)
    """

    window = np.asarray(window, dtype=np.float32)

    means, stds = get_normalization_parameters(config)

    # Reverse normalization.
    reconstructed = window * stds[:, None] + means[:, None]

    vibration_1 = float(np.sqrt(np.mean(reconstructed[0] ** 2)))
    vibration_2 = float(np.sqrt(np.mean(reconstructed[1] ** 2)))
    vibration_3 = float(np.sqrt(np.mean(reconstructed[2] ** 2)))
    vibration_4 = float(np.sqrt(np.mean(reconstructed[3] ** 2)))

    temperature_a = float(np.mean(reconstructed[4]))
    temperature_b = float(np.mean(reconstructed[5]))

    motor_current = float(np.sqrt(np.mean(reconstructed[6] ** 2)))

    return {
        "vibration_1": vibration_1,
        "vibration_2": vibration_2,
        "vibration_3": vibration_3,
        "vibration_4": vibration_4,
        "temperature_a": temperature_a,
        "temperature_b": temperature_b,
        "motor_current": motor_current,
    }


def save_to_supabase(experiment, window_index, window, result, config):
    """
    Save prediction and representative sensor readings
    to Supabase.
    """

    prediction_response = save_prediction(
        experiment_name=experiment,
        window_index=window_index,
        result=result,
        source="Live Simulation",
    )

    sensor_values = calculate_sensor_summary(
        window,
        config
    )

    save_sensor_reading(
        experiment_name=experiment,
        window_index=window_index,
        sensor_values=sensor_values,
        source="Live Simulation",
    )

    return prediction_response


def main():

    print("=" * 60)
    print("BearingSense Live Monitoring + Supabase")
    print("=" * 60)

    # Load trained model
    engine = InferenceEngine(
        model_path=MODEL_PATH,
        config_path=CONFIG_PATH,
        device="cpu"
    )

    # Load simulator
    simulator = BearingSimulator()

    print("\nLive monitoring started.")
    print("Supabase storage enabled.")
    print("Press CTRL+C to stop.\n")

    while True:

        # Get simulated sensor window
        simulated = simulator.next_window()

        experiment = simulated["experiment_name"]
        window_index = simulated["window_index"]
        window = simulated["window"]

        # AI prediction
        result = engine.predict_model_ready(window)

        # Save to Supabase
        try:

            save_to_supabase(
                experiment=experiment,
                window_index=window_index,
                window=window,
                result=result,
                config=engine.config
            )

            database_status = "Saved to Supabase"

        except Exception as e:

            database_status = f"Supabase ERROR: {e}"

        timestamp = datetime.now().strftime("%H:%M:%S")

        print(
            f"[{timestamp}] "
            f"{experiment:<18} | "
            f"Window: {window_index:<4} | "
            f"Prediction: {result['prediction']:<6} | "
            f"Confidence: {result['confidence'] * 100:6.2f}% | "
            f"Health: {result['health_status']:<15} | "
            f"{database_status}"
        )

        time.sleep(2)


if __name__ == "__main__":

    try:
        main()

    except KeyboardInterrupt:

        print(
            "\n\nBearingSense live monitoring stopped."
        )
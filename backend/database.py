import os
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client, Client

_dotenv_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=_dotenv_path)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Supabase credentials are missing from .env")

supabase: Client = create_client(
    SUPABASE_URL,
    SUPABASE_KEY
)


def test_supabase_connection():
    response = (
        supabase
        .table("predictions")
        .select("id")
        .limit(1)
        .execute()
    )

    return response.data


def save_prediction(
    experiment_name: str,
    window_index,
    result: dict,
    source: str = "Live Simulation"
):
    probabilities = result.get("probabilities", {})

    data = {
        "experiment_name": experiment_name,
        "window_index": window_index,

        "prediction": result["prediction"],
        "confidence": result["confidence"],

        "normal_probability": probabilities.get("Normal", 0.0),
        "bpfi_probability": probabilities.get("BPFI", 0.0),
        "bpfo_probability": probabilities.get("BPFO", 0.0),

        "health_status": result["health_status"],
        "severity": result["severity"],
        "fault": result["fault"],
        "recommendation": result["recommendation"],

        "source": source,
    }

    response = (
        supabase
        .table("predictions")
        .insert(data)
        .execute()
    )

    return response.data


def save_sensor_reading(
    experiment_name: str,
    window_index,
    sensor_values: dict,
    source: str = "Live Simulation"
):
    data = {
        "experiment_name": experiment_name,
        "window_index": window_index,
        "vibration_1": sensor_values["vibration_1"],
        "vibration_2": sensor_values["vibration_2"],
        "vibration_3": sensor_values["vibration_3"],
        "vibration_4": sensor_values["vibration_4"],
        "temperature_a": sensor_values["temperature_a"],
        "temperature_b": sensor_values["temperature_b"],
        "motor_current": sensor_values["motor_current"],
        "source": source,
    }

    response = (
        supabase
        .table("sensor_readings")
        .insert(data)
        .execute()
    )

    return response.data


def get_history(
    source_filter: str = None,
    prediction_filter: str = None,
    limit: int = 100,
    offset: int = 0
):
    query = (
        supabase
        .table("predictions")
        .select("*")
    )

    if source_filter and source_filter != "All Sources":
        query = query.eq("source", source_filter)

    if prediction_filter and prediction_filter != "All":
        query = query.eq("prediction", prediction_filter)

    response = (
        query
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )

    return response.data


def get_prediction_by_id(prediction_id: int):
    response = (
        supabase
        .table("predictions")
        .select("*")
        .eq("id", prediction_id)
        .limit(1)
        .execute()
    )

    return response.data[0] if response.data else None


def save_xai_result(prediction_id: int, importance: dict):
    """
    Persist channel importance percentages for a prediction.

    `importance` keys use the display names from CHANNEL_NAMES
    (e.g. "Vibration 1", "Temperature A", "Motor Current").
    """
    names = [
        "Vibration 1",
        "Vibration 2",
        "Vibration 3",
        "Vibration 4",
        "Temperature A",
        "Temperature B",
        "Motor Current",
    ]
    if any(name not in importance or importance[name] is None for name in names):
        raise ValueError("XAI importance values are incomplete")

    data = {
        "prediction_id": prediction_id,
        "vibration_1_importance": importance["Vibration 1"],
        "vibration_2_importance": importance["Vibration 2"],
        "vibration_3_importance": importance["Vibration 3"],
        "vibration_4_importance": importance["Vibration 4"],
        "temperature_a_importance": importance["Temperature A"],
        "temperature_b_importance": importance["Temperature B"],
        "motor_current_importance": importance["Motor Current"],
    }

    response = (
        supabase
        .table("xai_results")
        .insert(data)
        .execute()
    )

    return response.data


def get_latest_xai_result():
    """
    Fetch the most recent XAI result joined with its prediction.
    """
    response = (
        supabase
        .table("xai_results")
        .select("*, predictions(*)")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )

    return response.data[0] if response.data else None

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
from typing import Optional

import numpy as np
import torch

from backend.config import MODEL_PATH, CONFIG_PATH, CLASS_MAP
from backend.inference import InferenceEngine
from backend.schemas import (
    WindowRequest,
    PredictionResponse,
    ManualPredictionRequest,
    ManualPredictionResponse,
    ExplainPredictionRequest,
    ExplainPredictionResponse,
)
from backend.simulator import BearingSimulator
from backend.database import (
    save_prediction,
    save_sensor_reading,
    get_history,
    get_prediction_by_id,
    save_xai_result,
    get_latest_xai_result,
)
from backend.live_monitor import calculate_sensor_summary
from backend.xai import explain_prediction

app = FastAPI(
    title="BearingSense API",
    description="Smart Multimodal Bearing Fault Detection System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = InferenceEngine(
    model_path=MODEL_PATH,
    config_path=CONFIG_PATH,
    device="cpu"
)

simulator = BearingSimulator()

# Tracks the most recent prediction + its model-ready (7, 4096) window
# so POST /explain can explain the exact prediction currently displayed.
latest_prediction = {
    "prediction_id": None,
    "experiment_name": None,
    "window_index": None,
    "total_windows": 0,
    "prediction": None,
    "confidence": None,
    "window": None,
    "sensor_values": None,
    "result": None,
    "source": None,
    "persisted": False,
    "persistence_error": None,
    "timestamp": None,
}

# In-memory cache of model-ready windows keyed by prediction id,
# used to reconstruct windows for stored predictions.
window_cache = {}


def _prediction_result_from_record(record):
    if not record:
        return None

    return {
        "prediction": record.get("prediction"),
        "confidence": record.get("confidence"),
        "probabilities": {
            "Normal": record.get("normal_probability"),
            "BPFI": record.get("bpfi_probability"),
            "BPFO": record.get("bpfo_probability"),
        },
        "health_status": record.get("health_status"),
        "severity": record.get("severity"),
        "fault": record.get("fault"),
        "recommendation": record.get("recommendation"),
    }


def _simulation_payload(
    experiment_name,
    window_index,
    total_windows,
    window,
    result,
    sensor_values=None,
    prediction_id=None,
    prediction_saved=False,
    persisted=False,
    persistence_error=None,
    timestamp=None,
):
    return {
        "experiment_name": experiment_name,
        "experiment": experiment_name,
        "window_index": window_index,
        "total_windows": total_windows or 0,
        "window": window,
        "sensor_values": sensor_values,
        "window_representation": "model_ready_normalized",
        "sampling_rate_hz": 25600,
        "prediction_id": prediction_id,
        "prediction_saved": prediction_saved,
        "persisted": persisted,
        "persistence_error": persistence_error,
        "timestamp": timestamp or datetime.now(timezone.utc).isoformat(),
        **result,
    }


def _remember_prediction(
    experiment_name,
    window_index,
    total_windows,
    window,
    result,
    sensor_values,
    prediction_id,
    source,
    persisted=False,
    persistence_error=None,
    timestamp=None,
):
    timestamp = timestamp or datetime.now(timezone.utc).isoformat()
    latest_prediction.update({
        "prediction_id": prediction_id,
        "experiment_name": experiment_name,
        "window_index": window_index,
        "total_windows": total_windows or 0,
        "prediction": result["prediction"],
        "confidence": result["confidence"],
        "window": window,
        "sensor_values": sensor_values,
        "result": result,
        "source": source,
        "persisted": persisted,
        "persistence_error": persistence_error,
        "timestamp": timestamp,
    })

    if prediction_id is not None and window is not None:
        window_cache[prediction_id] = window


def _empty_simulation_payload():
    return _simulation_payload(
        experiment_name=None,
        window_index=None,
        total_windows=0,
        window=None,
        result={
            "prediction": None,
            "confidence": None,
            "probabilities": {},
            "health_status": None,
            "severity": None,
            "fault": None,
            "recommendation": None,
        },
        sensor_values=None,
        prediction_id=None,
    )


def _resolve_window(record):
    """Reconstruct the model-ready (7, 4096) window for a prediction record."""
    pid = record.get("id")
    if pid is not None and pid in window_cache:
        return window_cache[pid]

    experiment = record.get("experiment_name")
    window_index = record.get("window_index")

    if experiment and window_index is not None and experiment in simulator.windows:
        try:
            idx = int(window_index)
            data = simulator.windows[experiment]
            if 0 <= idx < len(data):
                return data[idx].T.tolist()
        except (TypeError, ValueError, IndexError):
            return None

    return None


@app.get("/")
def root():
    return {
        "project": "BearingSense",
        "status": "running",
        "model_loaded": engine.model_loaded
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model_loaded": engine.model_loaded
    }


@app.post("/predict", response_model=PredictionResponse)
def predict(request: WindowRequest):

    try:
        result = engine.predict_model_ready(request.window)

        _remember_prediction(
            experiment_name=None,
            window_index=None,
            total_windows=0,
            window=request.window,
            result=result,
            sensor_values=calculate_sensor_summary(request.window, engine.config),
            prediction_id=None,
            source="Live Simulation",
        )

        return result

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@app.post("/manual-predict", response_model=ManualPredictionResponse)
def manual_predict(request: ManualPredictionRequest):
    """
    Accepts seven scalar sensor values, constructs a simulated 7x4096
    model-ready window, returns a prediction, and persists both the
    prediction and sensor readings to Supabase with source = 'Manual Input'.
    """
    try:
        from backend.config import WINDOW_SIZE

        channels = [
            request.vibration_1,
            request.vibration_2,
            request.vibration_3,
            request.vibration_4,
            request.temperature_a,
            request.temperature_b,
            request.motor_current,
        ]

        window = [
            [channels[i]] * WINDOW_SIZE
            for i in range(len(channels))
        ]

        result = engine.predict_model_ready(window)

        sensor_values = {
            "vibration_1": request.vibration_1,
            "vibration_2": request.vibration_2,
            "vibration_3": request.vibration_3,
            "vibration_4": request.vibration_4,
            "temperature_a": request.temperature_a,
            "temperature_b": request.temperature_b,
            "motor_current": request.motor_current,
        }

        # Persist to Supabase
        try:
            saved_record = save_prediction(
                experiment_name="Manual Input",
                window_index=None,
                result=result,
                source="Manual Input"
            )
            prediction_id = saved_record[0]["id"] if saved_record else None

            save_sensor_reading(
                experiment_name="Manual Input",
                window_index=None,
                sensor_values=sensor_values,
                source="Manual Input"
            )
        except Exception as db_err:
            # Still return the prediction even if DB write fails
            # but log the error
            print(f"WARNING: Failed to save manual prediction to Supabase: {db_err}")
            prediction_id = None

        _remember_prediction(
            experiment_name="Manual Input",
            window_index=None,
            total_windows=0,
            window=window,
            result=result,
            sensor_values=sensor_values,
            prediction_id=prediction_id,
            source="Manual Input",
        )

        return {
            **result,
            "source": "Manual Input",
            "sensor_values": sensor_values,
            "prediction_id": prediction_id,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Manual prediction failed: {str(e)}"
        )


@app.get("/history")
def fetch_history(
    source: Optional[str] = Query(None, description="Filter by source"),
    prediction: Optional[str] = Query(None, description="Filter by prediction class"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    """
    Fetch prediction history from Supabase.
    Supports filtering by source and prediction class.
    """
    try:
        records = get_history(
            source_filter=source,
            prediction_filter=prediction,
            limit=limit,
            offset=offset,
        )
        return {"records": records, "count": len(records)}

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch history: {str(e)}"
        )


@app.get("/simulate/next")
def simulate_next(experiment_name: Optional[str] = Query(None)):

    try:
        simulated = simulator.next_window(experiment_name=experiment_name)
        window = simulated["window"]
        result = engine.predict_model_ready(window)
        sensor_values = calculate_sensor_summary(window, engine.config)
        prediction_id = None
        prediction_saved = False
        sensor_saved = False
        persistence_error = None

        try:
            saved = save_prediction(
                experiment_name=simulated["experiment_name"],
                window_index=simulated["window_index"],
                result=result,
                source="Live Simulation"
            )
            if saved:
                prediction_id = saved[0].get("id")
                prediction_saved = prediction_id is not None

            if prediction_saved:
                try:
                    saved_sensor = save_sensor_reading(
                        experiment_name=simulated["experiment_name"],
                        window_index=simulated["window_index"],
                        sensor_values=sensor_values,
                        source="Live Simulation"
                    )
                    sensor_saved = bool(saved_sensor)
                    if not sensor_saved:
                        persistence_error = "Prediction was saved, but sensor data was not saved."
                except Exception:
                    persistence_error = "Prediction was saved, but sensor data was not saved."
            else:
                persistence_error = "Prediction was not saved."
        except Exception:
            persistence_error = "The latest prediction could not be saved."

        persisted = prediction_saved and sensor_saved
        timestamp = datetime.now(timezone.utc).isoformat()
        total_windows = simulated.get("total_windows")

        _remember_prediction(
            experiment_name=simulated["experiment_name"],
            window_index=simulated["window_index"],
            total_windows=total_windows,
            window=window,
            result=result,
            sensor_values=sensor_values,
            prediction_id=prediction_id,
            source="Live Simulation",
            persisted=persisted,
            persistence_error=persistence_error,
            timestamp=timestamp,
        )

        return _simulation_payload(
            experiment_name=simulated["experiment_name"],
            window_index=simulated["window_index"],
            total_windows=total_windows,
            window=window,
            result=result,
            sensor_values=sensor_values,
            prediction_id=prediction_id,
            prediction_saved=prediction_saved,
            persisted=persisted,
            persistence_error=persistence_error,
            timestamp=timestamp,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@app.get("/simulate/latest")
def latest_simulation():

    if latest_prediction.get("source") == "Live Simulation" and latest_prediction.get("result"):
        return _simulation_payload(
            experiment_name=latest_prediction.get("experiment_name"),
            window_index=latest_prediction.get("window_index"),
            total_windows=latest_prediction.get("total_windows"),
            window=latest_prediction.get("window"),
            result=latest_prediction["result"],
            sensor_values=latest_prediction.get("sensor_values"),
            prediction_id=latest_prediction.get("prediction_id"),
            prediction_saved=latest_prediction.get("prediction_id") is not None,
            persisted=latest_prediction.get("persisted", False),
            persistence_error=latest_prediction.get("persistence_error"),
            timestamp=latest_prediction.get("timestamp"),
        )

    try:
        records = get_history(
            source_filter="Live Simulation",
            limit=1,
            offset=0,
        )
        if not records:
            candidate_records = get_history(limit=1, offset=0)
            if candidate_records and candidate_records[0].get("source") in (None, "Live Simulation"):
                records = candidate_records
    except Exception:
        records = []

    if not records:
        return _empty_simulation_payload()

    record = records[0]
    result = _prediction_result_from_record(record)
    window = _resolve_window(record)
    sensor_values = None
    if window is not None:
        try:
            sensor_values = calculate_sensor_summary(window, engine.config)
        except Exception:
            sensor_values = None

    total_windows = None
    experiment_name = record.get("experiment_name")
    if experiment_name in simulator.windows:
        total_windows = len(simulator.windows[experiment_name])

    return _simulation_payload(
        experiment_name=experiment_name,
        window_index=record.get("window_index"),
        total_windows=total_windows,
        window=window,
        result=result,
        sensor_values=sensor_values,
        prediction_id=record.get("id"),
        prediction_saved=True,
        persisted=window is not None,
    )


@app.get("/experiments")
def get_experiments():
    return {
        "experiments": [
            {
                "name": "0Nm_Normal",
                "type": "Normal",
                "label": "Normal",
                "windows": 3749
            },
            {
                "name": "0Nm_BPFI_03",
                "type": "BPFI",
                "label": "BPFI",
                "windows": 749
            },
            {
                "name": "0Nm_BPFO_03",
                "type": "BPFO",
                "label": "BPFO",
                "windows": 749
            }
        ]
    }
@app.post("/simulate/reset")
def simulate_reset():

    return simulator.reset()


def _prediction_name_to_index(prediction_name):
    for idx, name in CLASS_MAP.items():
        if name == prediction_name:
            return idx
    return None


def _persist_latest_prediction():
    """
    Persist the currently tracked prediction to Supabase if it has no
    prediction_id yet, returning its new id.
    """
    if latest_prediction.get("prediction_id") is not None:
        return latest_prediction["prediction_id"]

    if not latest_prediction.get("prediction") or not latest_prediction.get("result"):
        return None

    saved = save_prediction(
        experiment_name=latest_prediction.get("experiment_name") or "Live Simulation",
        window_index=latest_prediction.get("window_index"),
        result=latest_prediction["result"],
        source=latest_prediction.get("source", "Live Simulation"),
    )

    if saved:
        prediction_id = saved[0]["id"]
        latest_prediction["prediction_id"] = prediction_id
        if latest_prediction.get("window") is not None:
            window_cache[prediction_id] = latest_prediction["window"]
        return prediction_id

    return None


@app.post("/explain", response_model=ExplainPredictionResponse)
def explain_prediction_endpoint(request: Optional[ExplainPredictionRequest] = None):

    if not engine.model_loaded:
        raise HTTPException(
            status_code=503,
            detail="Model is not loaded. Cannot generate an explanation."
        )

    req = request or ExplainPredictionRequest()
    prediction_id = req.prediction_id

    # ---- Determine which prediction/window to explain ----
    if prediction_id is not None:
        record = get_prediction_by_id(prediction_id)
        if not record:
            raise HTTPException(
                status_code=404,
                detail=f"Prediction id {prediction_id} not found."
            )

        window = _resolve_window(record)
        if window is None:
            raise HTTPException(
                status_code=404,
                detail=f"Sensor window unavailable for prediction id {prediction_id}."
            )

        prediction_name = record.get("prediction")
        confidence = record.get("confidence")
    else:
        if not latest_prediction.get("prediction") or latest_prediction.get("window") is None:
            raise HTTPException(
                status_code=404,
                detail="No current prediction. Run a simulated prediction first."
            )

        prediction_id = _persist_latest_prediction()

        window = latest_prediction["window"]
        prediction_name = latest_prediction["prediction"]
        confidence = latest_prediction["confidence"]

    if prediction_id is None:
        raise HTTPException(
            status_code=500,
            detail="Unable to persist the prediction before generating the explanation."
        )

    target_class = _prediction_name_to_index(prediction_name)
    if target_class is None:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown prediction class: {prediction_name}"
        )

    # ---- Model-ready window is used directly (already processed/normalized) ----
    window_np = np.asarray(window, dtype=np.float32)
    if window_np.shape != (7, 4096):
        raise HTTPException(
            status_code=400,
            detail=f"Expected a model-ready window of shape (7, 4096), got {window_np.shape}."
        )

    input_tensor = torch.tensor(
        window_np,
        dtype=torch.float32
    ).unsqueeze(0).to(engine.device)

    # ---- Run Integrated Gradients (200 steps) ----
    try:
        explanation = explain_prediction(
            engine.model,
            input_tensor,
            target_class,
            n_steps=200,
            device=engine.device,
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"XAI calculation failed: {str(e)}"
        )

    importance = explanation["channel_importance"]

    # ---- Persist the XAI result ----
    try:
        save_xai_result(prediction_id, importance)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save XAI result to Supabase: {str(e)}"
        )

    return {
        "prediction_id": prediction_id,
        "prediction": explanation["prediction"],
        "confidence": round(float(confidence or 0.0), 4),
        "method": explanation["method"],
        "steps": explanation["steps"],
        "importance": importance,
    }


@app.get("/explain/latest")
def latest_xai_result():
    """
    Return the most recently stored XAI result joined with its prediction,
    so the UI can restore the last explanation after a page refresh.
    """
    try:
        record = get_latest_xai_result()
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch latest XAI result: {str(e)}"
        )

    if not record:
        return {
            "prediction_id": None,
            "prediction": None,
            "confidence": None,
            "method": "Integrated Gradients",
            "steps": 200,
            "importance": None,
        }

    prediction = record.get("predictions") or {}
    if isinstance(prediction, list):
        prediction = prediction[0] if prediction else {}

    importance_fields = {
        "Vibration 1": "vibration_1_importance",
        "Vibration 2": "vibration_2_importance",
        "Vibration 3": "vibration_3_importance",
        "Vibration 4": "vibration_4_importance",
        "Temperature A": "temperature_a_importance",
        "Temperature B": "temperature_b_importance",
        "Motor Current": "motor_current_importance",
    }
    importance = (
        {
            name: record.get(field)
            for name, field in importance_fields.items()
        }
        if all(record.get(field) is not None for field in importance_fields.values())
        else None
    )

    return {
        "prediction_id": record.get("prediction_id"),
        "prediction": prediction.get("prediction"),
        "confidence": prediction.get("confidence"),
        "method": "Integrated Gradients",
        "steps": 200,
        "importance": importance or None,
    }

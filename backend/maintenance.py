from backend.config import MAINTENANCE_RECOMMENDATIONS, CLASS_MAP


def get_maintenance_recommendation(prediction, confidence):
    if confidence < 0.7:
        return MAINTENANCE_RECOMMENDATIONS["Uncertain"]

    return MAINTENANCE_RECOMMENDATIONS.get(prediction, MAINTENANCE_RECOMMENDATIONS["Uncertain"])


def get_health_status(prediction, confidence):
    if confidence < 0.7:
        return "Uncertain"

    return "Healthy" if prediction == "Normal" else "Fault Detected"

from database import save_prediction


test_result = {
    "prediction": "BPFI",
    "confidence": 0.9997,

    "class_probabilities": {
        "Normal": 0.0000,
        "BPFI": 0.9997,
        "BPFO": 0.0003
    },

    "health_status": "Fault Detected",
    "severity": "High",
    "fault": "Inner race bearing fault detected",
    "recommendation": (
        "Inspect the bearing inner race and plan "
        "bearing replacement or maintenance."
    )
}


try:
    result = save_prediction(
        experiment_name="0Nm_BPFI_03",
        window_index=0,
        result=test_result
    )

    print("✓ Prediction saved to Supabase")
    print("Inserted row:", result)

except Exception as e:
    print("✗ Failed to save prediction")
    print("Error:", e)
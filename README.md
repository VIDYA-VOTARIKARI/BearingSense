# BearingSense - Smart Multimodal Fault Detection System

AI-based predictive maintenance for traction motor bearings using multimodal sensor fusion.

## Overview

BearingSense is a web-based intelligent bearing condition monitoring system that detects bearing faults using multiple sensor signals (vibration, temperature, motor current) through a trained Hybrid CNN-Transformer model.

## Features

- Real-time simulated monitoring using historical sensor data
- Multimodal sensor fusion (7 channels)
- 3-class fault classification (Normal, BPFI, BPFO)
- Explainable AI using Integrated Gradients (Captum)
- Interactive sensor visualization
- Maintenance recommendations
- Prediction history tracking

## Architecture

```
Frontend (React + Vite + Tailwind)
         ↓
Backend (FastAPI + Python)
         ↓
PyTorch Model (CNN-Transformer)
         ↓
KAIST Dataset Simulator
```

## Prerequisites

- Python 3.8+
- Node.js 16+
- npm or yarn

## Installation

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

## Model Files

Place the following files in the `models/` directory:

- `bearing_sense_cnn_transformer_best.pth` - Trained model weights
- `model1_preprocessing_config.json` - Preprocessing configuration

## Running the Application

### Generate Sample Data

```bash
cd data
python generate_sample.py
```

### Start Backend

```bash
cd backend
uvicorn main:app --reload
```

Backend will be available at `http://localhost:8000`

### Start Frontend

```bash
cd frontend
npm run dev
```

Frontend will be available at `http://localhost:5173`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API status |
| GET | `/health` | Health check |
| POST | `/predict` | Predict fault from sensor window |
| POST | `/explain` | Get explanation using Integrated Gradients |
| POST | `/recommend` | Get maintenance recommendation |
| GET | `/experiments` | List available experiments |
| POST | `/experiments/{name}/select` | Select experiment |
| GET | `/experiments/{name}/next` | Get next window |

## Sensor Channels

1. Vibration 1
2. Vibration 2
3. Vibration 3
4. Vibration 4
5. Temperature A
6. Temperature B
7. Motor Current

## Model Performance

- Test Accuracy: 99.41%
- Macro Precision: 99.13%
- Macro Recall: 99.64%
- Macro F1: 99.38%

## Dataset

BearingSense uses the KAIST rotating-machine bearing dataset for model development and historical-data simulation. The target application is traction motor bearing monitoring. Physical traction-motor sensors are not directly connected in the current prototype.

## Limitations

- Simulated monitoring using historical data (not real-time IoT sensors)
- Single machine monitoring
- Limited to 3 fault classes

## Future Improvements

- Real IoT sensor integration
- Multiple machine support
- Additional fault types
- Edge deployment
- Alert notifications
- Model retraining from UI

## License

Academic/Research Use

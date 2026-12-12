import React, { useState } from 'react';
import { Keyboard, RotateCcw, AlertTriangle, CheckCircle, Activity, Info, Check } from 'lucide-react';
import { manualPredict } from '../services/api';
import { useMonitoring } from '../hooks/useMonitoring';

const initialFields = {
  vibration_1: '',
  vibration_2: '',
  vibration_3: '',
  vibration_4: '',
  temperature_a: '',
  temperature_b: '',
  motor_current: '',
};

const fieldLabels = {
  vibration_1: 'Vibration 1',
  vibration_2: 'Vibration 2',
  vibration_3: 'Vibration 3',
  vibration_4: 'Vibration 4',
  temperature_a: 'Temperature A',
  temperature_b: 'Temperature B',
  motor_current: 'Motor Current',
};

const placeholders = {
  vibration_1: 'e.g. 0.042',
  vibration_2: 'e.g. 0.038',
  vibration_3: 'e.g. 0.045',
  vibration_4: 'e.g. 0.037',
  temperature_a: 'e.g. 45.2',
  temperature_b: 'e.g. 38.7',
  motor_current: 'e.g. 1.85',
};

const fieldTypes = {
  vibration_1: 'vibration',
  vibration_2: 'vibration',
  vibration_3: 'vibration',
  vibration_4: 'vibration',
  temperature_a: 'temperature',
  temperature_b: 'temperature',
  motor_current: 'current',
};

const unitLabels = {
  vibration: 'm/s²',
  temperature: '°C',
  current: 'A',
};

export default function ManualInput() {
  const { addManualRecord, setPrediction } = useMonitoring();
  const [values, setValues] = useState({ ...initialFields });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [recordStatus, setRecordStatus] = useState(null);

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    for (const [key, val] of Object.entries(values)) {
      if (val === '' || val === null || val === undefined) {
        newErrors[key] = 'Required';
      } else {
        const num = parseFloat(val);
        if (isNaN(num)) {
          newErrors[key] = 'Must be a number';
        } else if (!isFinite(num)) {
          newErrors[key] = 'Must be a finite number';
        }
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);
    setResult(null);
    setRecordStatus(null);

    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {};
      for (const [key, val] of Object.entries(values)) {
        payload[key] = parseFloat(val);
      }
      const data = await manualPredict(payload);
      setResult(data);

      // Update global dashboard prediction
      setPrediction({
        prediction: data.prediction,
        confidence: data.confidence,
        probabilities: data.probabilities,
        health_status: data.health_status,
        severity: data.severity,
        fault: data.fault,
        recommendation: data.recommendation,
        prediction_id: data.prediction_id,
        sensor_values: data.sensor_values,
        source: 'Manual Input',
        timestamp: new Date().toISOString(),
      });

      // Add to in-memory session history
      addManualRecord({
        timestamp: new Date().toLocaleTimeString(),
        experiment: 'Manual Input',
        window: '---',
        prediction: data.prediction,
        confidence: data.confidence,
        health: data.health_status,
        severity: data.severity,
        source: 'Manual Input',
      });

      setRecordStatus('success');
      setTimeout(() => setRecordStatus(null), 4000);
    } catch (err) {
      setServerError(err.message || 'Failed to connect to backend');
      setRecordStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setValues({ ...initialFields });
    setErrors({});
    setResult(null);
    setServerError(null);
    setRecordStatus(null);
  };

  const getHealthBadgeClass = (status) => {
    if (status === 'Healthy') return 'status-badge status-healthy';
    if (status === 'Fault Detected') return 'status-badge status-fault';
    return 'status-badge status-uncertain';
  };

  const getSeverityClass = (severity) => {
    if (severity === 'Low') return 'status-badge status-healthy';
    if (severity === 'High') return 'status-badge status-fault';
    return 'status-badge status-uncertain';
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Keyboard className="w-6 h-6 text-primary-500" />
        <div>
          <h1 className="text-2xl font-bold">Manual Sensor Input</h1>
          <p className="text-sm text-industrial-400 mt-1">
            Enter sensor values manually for demonstration and testing when physical sensors are unavailable.
          </p>
        </div>
      </div>

      {/* Information box */}
      <div className="card bg-primary-500/10 border-primary-500/30">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-primary-400 mt-0.5 shrink-0" />
          <div>
            <h3 className="font-semibold text-primary-400 mb-1">Manual Simulation Mode</h3>
            <p className="text-sm text-industrial-400">
              Physical sensors are not connected. Entered values are processed through the BearingSense
              prediction pipeline and stored as timestamped monitoring records.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input form */}
        <form onSubmit={handleSubmit} className="card space-y-5">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary-500" />
            Sensor Values
          </h3>

          {Object.keys(initialFields).map((key) => (
            <div key={key}>
              <label className="block text-sm text-industrial-400 mb-1.5">
                {fieldLabels[key]}
                <span className="ml-2 text-xs text-industrial-500">
                  ({unitLabels[fieldTypes[key]]})
                </span>
              </label>
              <input
                type="number"
                step="any"
                value={values[key]}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={placeholders[key]}
                className={`input w-full ${errors[key] ? 'border-red-500 focus:ring-red-500' : ''}`}
              />
              {errors[key] && (
                <p className="text-xs text-red-400 mt-1">{errors[key]}</p>
              )}
            </div>
          ))}

          {serverError && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-sm text-red-400">{serverError}</p>
            </div>
          )}

          {recordStatus === 'success' && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2">
              <Check className="w-4 h-4 text-green-400" />
              <p className="text-sm text-green-400">Prediction recorded successfully.</p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary flex items-center gap-2 flex-1"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Running prediction...
                </>
              ) : (
                <>
                  <Activity className="w-4 h-4" />
                  Run Prediction
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn btn-secondary flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </form>

        {/* Results panel */}
        <div className="space-y-6">
          {result && (
            <>
              {/* Prediction result card */}
              <div className="card">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-semibold">Prediction Result</h3>
                  <span className="status-badge bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs">
                    Manual Input
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Health Status */}
                  <div className="flex justify-between items-center py-3 border-b border-industrial-700">
                    <span className="text-industrial-400">Health</span>
                    <span className={getHealthBadgeClass(result.health_status)}>
                      {result.health_status === 'Healthy' ? (
                        <span className="flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4" /> {result.health_status}
                        </span>
                      ) : result.health_status === 'Fault Detected' ? (
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" /> {result.health_status}
                        </span>
                      ) : (
                        result.health_status
                      )}
                    </span>
                  </div>

                  {/* Prediction */}
                  <div className="flex justify-between items-center py-3 border-b border-industrial-700">
                    <span className="text-industrial-400">Prediction</span>
                    <span className={`text-xl font-bold ${
                      result.prediction === 'Normal' ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {result.prediction}
                    </span>
                  </div>

                  {/* Confidence */}
                  <div className="flex justify-between items-center py-3 border-b border-industrial-700">
                    <span className="text-industrial-400">Confidence</span>
                    <span className="text-xl font-bold">
                      {(result.confidence * 100).toFixed(1)}%
                    </span>
                  </div>

                  {/* Severity */}
                  <div className="flex justify-between items-center py-3 border-b border-industrial-700">
                    <span className="text-industrial-400">Severity</span>
                    <span className={getSeverityClass(result.severity)}>
                      {result.severity}
                    </span>
                  </div>

                  {/* Fault */}
                  <div className="py-3">
                    <span className="text-industrial-400 block mb-2">Fault</span>
                    <p className="text-white">{result.fault}</p>
                  </div>

                  {/* Recommendation */}
                  <div className="py-3 bg-industrial-700/50 rounded-lg px-4">
                    <span className="text-industrial-400 block mb-2">Recommendation</span>
                    <p className="text-white text-sm">{result.recommendation}</p>
                  </div>
                </div>
              </div>

              {/* Class probabilities */}
              <div className="card">
                <h3 className="text-lg font-semibold mb-5">Class Probabilities</h3>
                <div className="space-y-3">
                  {Object.entries(result.probabilities || {}).map(([className, prob]) => (
                    <div key={className}>
                      <div className="flex justify-between items-center mb-2">
                        <span className={className === result.prediction ? 'font-bold text-white' : 'text-industrial-400'}>
                          {className}
                        </span>
                        <span className={className === result.prediction ? 'font-bold text-white' : 'text-industrial-400'}>
                          {(prob * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-industrial-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            className === result.prediction ? 'bg-primary-500' : 'bg-industrial-500'
                          }`}
                          style={{ width: `${prob * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {!result && !loading && !serverError && (
            <div className="card text-center text-industrial-400 py-12">
              <Keyboard className="w-12 h-12 mx-auto mb-4 text-industrial-600" />
              <p>Enter sensor values and click "Run Prediction" to see results.</p>
              <p className="text-sm text-industrial-500 mt-2">Results are saved to Supabase automatically.</p>
            </div>
          )}

          {/* Sensor summary (shown when result exists) */}
          {result && result.sensor_values && (
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Sensor Summary</h3>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(result.sensor_values).map(([key, val]) => (
                  <div key={key} className="bg-industrial-700/50 rounded-lg px-3 py-2">
                    <span className="text-xs text-industrial-400 block">{fieldLabels[key]}</span>
                    <span className="text-sm font-medium text-white">
                      {val} <span className="text-industrial-500">{unitLabels[fieldTypes[key]]}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-industrial-800 rounded-xl p-8 flex flex-col items-center gap-4 border border-industrial-700">
            <div className="w-12 h-12 border-4 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
            <p className="text-white font-medium">Running prediction...</p>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect } from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import {
  Play, Pause, Square, RotateCcw, Radio,
  AlertTriangle, CheckCircle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const SENSOR_KEYS = [
  'vibration_1', 'vibration_2', 'vibration_3', 'vibration_4',
  'temperature_a', 'temperature_b', 'motor_current'
];

const SENSOR_LABELS = [
  'Vibration 1', 'Vibration 2', 'Vibration 3', 'Vibration 4',
  'Temperature A', 'Temperature B', 'Motor Current'
];

const SENSOR_UNITS = ['m/s²', 'm/s²', 'm/s²', 'm/s²', '°C', '°C', 'A'];

function formatSensorValue(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '---';
  return Number(value).toFixed(3);
}

function getChartData(channelIdx, sensorData) {
  const channel = sensorData?.[channelIdx];
  if (!Array.isArray(channel)) return [];
  return channel.slice(0, 300).map((value, idx) => ({ time: idx, value }));
}

function SensorValue({ label, unit, value }) {
  return (
    <div className="card">
      <div className="text-industrial-400 text-sm">{label}</div>
      <div className="text-2xl font-bold mt-2">
        {formatSensorValue(value)} <span className="text-sm text-industrial-400">{unit}</span>
      </div>
    </div>
  );
}

export default function LiveMonitoring() {
  const {
    experiments, selectedExperiment, currentWindow, totalWindows,
    prediction, sensorData, sensorValues, isMonitoring, isPaused, loading,
    backendStatus, monitorError, lastUpdated,
    loadExperiments, selectExp, startMonitoring, pauseMonitoring,
    resumeMonitoring, stopMonitoring, restartMonitoring
  } = useMonitoring();

  useEffect(() => {
    loadExperiments();
  }, [loadExperiments]);

  const healthStatus = prediction?.health_status;
  const healthColor = healthStatus === 'Healthy'
    ? 'text-green-400'
    : healthStatus === 'Uncertain'
      ? 'text-yellow-400'
      : 'text-red-400';
  const windowLabel = sensorData
    ? `${currentWindow} / ${totalWindows || '---'}`
    : '---';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Radio className="w-6 h-6 text-primary-500" />
          <h1 className="text-2xl font-bold">Live Monitoring</h1>
        </div>
        <div className="text-sm text-industrial-400">
          Window: {windowLabel}
        </div>
      </div>

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm text-industrial-400 mb-2 block">Experiment</label>
            <select
              className="input w-full"
              value={selectedExperiment || ''}
              onChange={(event) => selectExp(event.target.value)}
              disabled={isMonitoring}
            >
              <option value="">Automatic sequence</option>
              {experiments.map((experiment) => (
                <option key={experiment.name} value={experiment.name}>
                  {experiment.name} ({experiment.label || experiment.type})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            {!isMonitoring ? (
              <button
                onClick={startMonitoring}
                disabled={loading}
                className="btn btn-primary flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> Start
              </button>
            ) : (
              <>
                <button
                  onClick={isPaused ? resumeMonitoring : pauseMonitoring}
                  className="btn btn-secondary flex items-center gap-2"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button onClick={stopMonitoring} className="btn btn-danger flex items-center gap-2">
                  <Square className="w-4 h-4" /> Stop
                </button>
                <button
                  onClick={restartMonitoring}
                  disabled={loading}
                  className="btn btn-secondary flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" /> Restart
                </button>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-4">
            <div className={`w-3 h-3 rounded-full ${
              isMonitoring && !isPaused ? 'bg-green-500 animate-pulse' : 'bg-industrial-500'
            }`} />
            <span className="text-sm">
              {isMonitoring ? (isPaused ? 'Paused' : 'Active') : 'Inactive'}
            </span>
          </div>
        </div>
        <div className="mt-3 text-xs text-industrial-500">
          {backendStatus === 'connected' ? 'Backend connected' : 'Backend unavailable'}
          {lastUpdated ? ` · Last update ${new Date(lastUpdated).toLocaleTimeString()}` : ''}
        </div>
      </div>

      {monitorError && (
        <div className="flex items-center gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          <p className="text-sm text-yellow-300">{monitorError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card text-center">
          <div className="text-industrial-400 text-sm mb-2">Prediction</div>
          <div className={`text-4xl font-bold ${
            prediction?.prediction === 'Normal' ? 'text-green-400' : 'text-red-400'
          }`}>
            {prediction?.prediction || '---'}
          </div>
        </div>

        <div className="card text-center">
          <div className="text-industrial-400 text-sm mb-2">Confidence</div>
          <div className="text-4xl font-bold">
            {prediction?.confidence !== undefined ? `${(prediction.confidence * 100).toFixed(1)}%` : '---'}
          </div>
        </div>

        <div className="card text-center">
          <div className="text-industrial-400 text-sm mb-2">Health</div>
          <div className={`text-2xl font-bold flex items-center justify-center gap-2 ${healthColor}`}>
            {healthStatus === 'Healthy' ? (
              <><CheckCircle className="w-6 h-6" /> Healthy</>
            ) : healthStatus === 'Fault Detected' ? (
              <><AlertTriangle className="w-6 h-6" /> Fault Detected</>
            ) : healthStatus === 'Uncertain' ? (
              <><AlertTriangle className="w-6 h-6" /> Uncertain</>
            ) : '---'}
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Current Sensor Values</h2>
          {prediction?.persisted === false && (
            <span className="text-xs text-yellow-400">Prediction available; database persistence unavailable</span>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
          {SENSOR_KEYS.map((key, index) => (
            <SensorValue
              key={key}
              label={SENSOR_LABELS[index]}
              unit={SENSOR_UNITS[index]}
              value={sensorValues?.[key]}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="chart-container">
          <h3 className="text-lg font-semibold mb-4">Vibration Channels</h3>
          <div className="grid grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-40">
                <div className="text-xs text-industrial-400 mb-1">Vibration {index + 1}</div>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getChartData(index, sensorData)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }} />
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" dot={false} strokeWidth={1.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="chart-container">
            <h3 className="text-lg font-semibold mb-4">Temperature</h3>
            <div className="grid grid-cols-2 gap-4">
              {[4, 5].map((index, channelIndex) => (
                <div key={index} className="h-32">
                  <div className="text-xs text-industrial-400 mb-1">
                    Temperature {channelIndex === 0 ? 'A' : 'B'}
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={getChartData(index, sensorData)}>
                      <Line type="monotone" dataKey="value" stroke="#f59e0b" dot={false} strokeWidth={1.5} />
                      <Tooltip />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ))}
            </div>
          </div>

          <div className="chart-container">
            <h3 className="text-lg font-semibold mb-4">Motor Current</h3>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getChartData(6, sensorData)}>
                  <Line type="monotone" dataKey="value" stroke="#10b981" dot={false} strokeWidth={1.5} />
                  <Tooltip />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-3 text-sm text-industrial-400">
          <div className="animate-spin w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full" />
          Updating sensor window and prediction...
        </div>
      )}
    </div>
  );
}

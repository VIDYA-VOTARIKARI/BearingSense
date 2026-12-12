import React from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import { AlertTriangle, CheckCircle, Activity } from 'lucide-react';

export default function FaultDiagnosis() {
  const { prediction } = useMonitoring();

  if (!prediction) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-primary-500" />
          <h1 className="text-2xl font-bold">Fault Diagnosis</h1>
        </div>
        <div className="card text-center text-industrial-400">
          No prediction available. Start live monitoring to view diagnosis.
        </div>
      </div>
    );
  }

  const isHealthy = prediction.prediction === 'Normal';
  const probabilities = prediction.probabilities || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-6 h-6 text-primary-500" />
        <h1 className="text-2xl font-bold">Fault Diagnosis</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-6">Diagnosis Results</h3>

          <div className="space-y-4">
            <div className="flex justify-between items-center py-3 border-b border-industrial-700">
              <span className="text-industrial-400">Prediction</span>
              <span className={`text-2xl font-bold ${
                isHealthy ? 'text-green-400' : 'text-red-400'
              }`}>
                {prediction.prediction}
              </span>
            </div>

            <div className="flex justify-between items-center py-3 border-b border-industrial-700">
              <span className="text-industrial-400">Confidence</span>
              <span className="text-2xl font-bold">{(prediction.confidence * 100).toFixed(1)}%</span>
            </div>

            <div className="flex justify-between items-center py-3 border-b border-industrial-700">
              <span className="text-industrial-400">Health Status</span>
              <span className={`flex items-center gap-2 ${
                prediction.health_status === 'Healthy' ? 'text-green-400' : 'text-red-400'
              }`}>
                {prediction.health_status === 'Healthy' ? (
                  <><CheckCircle className="w-5 h-5" /> {prediction.health_status}</>
                ) : (
                  <><AlertTriangle className="w-5 h-5" /> {prediction.health_status}</>
                )}
              </span>
            </div>

            <div className="flex justify-between items-center py-3 border-b border-industrial-700">
              <span className="text-industrial-400">Severity</span>
              <span className={`status-badge ${
                prediction.severity === 'Low' ? 'status-healthy' : 'status-fault'
              }`}>
                {prediction.severity}
              </span>
            </div>

            <div className="py-3">
              <span className="text-industrial-400 block mb-2">Detected Fault</span>
              <p className="text-white">{prediction.fault}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-6">Class Probabilities</h3>

          <div className="space-y-4">
            {Object.entries(probabilities).map(([className, prob]) => (
              <div key={className}>
                <div className="flex justify-between items-center mb-2">
                  <span className={className === prediction.prediction ? 'font-bold text-white' : 'text-industrial-400'}>
                    {className}
                  </span>
                  <span className={className === prediction.prediction ? 'font-bold text-white' : 'text-industrial-400'}>
                    {(prob * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-industrial-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      className === prediction.prediction ? 'bg-primary-500' : 'bg-industrial-500'
                    }`}
                    style={{ width: `${prob * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 p-4 bg-industrial-700/50 rounded-lg">
            <h4 className="font-semibold mb-2">Confidence Level</h4>
            {prediction.confidence >= 0.7 ? (
              <p className="text-green-400">High Confidence - Prediction reliable</p>
            ) : (
              <p className="text-yellow-400">Low Confidence - Collect additional sensor data</p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Fault Definitions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-industrial-700/50 rounded-lg">
            <h4 className="font-semibold text-green-400 mb-2">Normal</h4>
            <p className="text-sm text-industrial-400">No detected bearing fault. The bearing is operating within normal parameters.</p>
          </div>
          <div className="p-4 bg-industrial-700/50 rounded-lg">
            <h4 className="font-semibold text-red-400 mb-2">BPFI</h4>
            <p className="text-sm text-industrial-400">Ball Pass Frequency Inner Race fault. Indicates damage to the bearing inner race.</p>
          </div>
          <div className="p-4 bg-industrial-700/50 rounded-lg">
            <h4 className="font-semibold text-red-400 mb-2">BPFO</h4>
            <p className="text-sm text-industrial-400">Ball Pass Frequency Outer Race fault. Indicates damage to the bearing outer race.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

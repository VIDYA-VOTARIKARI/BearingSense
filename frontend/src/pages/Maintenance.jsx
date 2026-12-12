import React from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import { Wrench, AlertTriangle, CheckCircle, Shield } from 'lucide-react';

export default function Maintenance() {
  const { prediction } = useMonitoring();

  if (!prediction) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Wrench className="w-6 h-6 text-primary-500" />
          <h1 className="text-2xl font-bold">Maintenance</h1>
        </div>
        <div className="card text-center text-industrial-400">
          No maintenance data available. Start live monitoring to view recommendations.
        </div>
      </div>
    );
  }

  const isHealthy = prediction.health_status === 'Healthy';
  const isHighPriority = prediction.severity === 'High';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Wrench className="w-6 h-6 text-primary-500" />
        <h1 className="text-2xl font-bold">Maintenance</h1>
      </div>

      <div className={`card border-2 ${
        isHealthy ? 'border-green-500/50' : 'border-red-500/50'
      }`}>
        <div className="flex items-center gap-4 mb-6">
          {isHealthy ? (
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
          )}
          <div>
            <div className={`text-sm font-medium ${
              isHealthy ? 'text-green-400' : 'text-red-400'
            }`}>
              {isHealthy ? 'HEALTHY' : 'HIGH PRIORITY'}
            </div>
            <h2 className="text-2xl font-bold">{prediction.fault}</h2>
          </div>
        </div>

        <div className="bg-industrial-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold mb-4">Recommended Action</h3>
          <p className="text-industrial-300 leading-relaxed text-lg">
            {prediction.recommendation}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="text-center p-4 bg-industrial-700/30 rounded-lg">
            <div className="text-industrial-400 text-sm">Prediction</div>
            <div className="text-xl font-bold mt-1">{prediction.prediction}</div>
          </div>
          <div className="text-center p-4 bg-industrial-700/30 rounded-lg">
            <div className="text-industrial-400 text-sm">Confidence</div>
            <div className="text-xl font-bold mt-1">{(prediction.confidence * 100).toFixed(1)}%</div>
          </div>
          <div className="text-center p-4 bg-industrial-700/30 rounded-lg">
            <div className="text-industrial-400 text-sm">Health Status</div>
            <div className={`text-xl font-bold mt-1 ${
              isHealthy ? 'text-green-400' : 'text-red-400'
            }`}>
              {prediction.health_status}
            </div>
          </div>
          <div className="text-center p-4 bg-industrial-700/30 rounded-lg">
            <div className="text-industrial-400 text-sm">Severity</div>
            <div className={`status-badge mt-2 ${
              prediction.severity === 'Low' ? 'status-healthy' : 'status-fault'
            }`}>
              {prediction.severity}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Maintenance Guidelines</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-industrial-700/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-green-400" />
              <h4 className="font-semibold">Normal Operation</h4>
            </div>
            <ul className="text-sm text-industrial-400 space-y-1">
              <li>Continue routine monitoring</li>
              <li>Schedule periodic inspections</li>
              <li>Document operating conditions</li>
            </ul>
          </div>
          <div className="p-4 bg-industrial-700/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <h4 className="font-semibold">Fault Detected</h4>
            </div>
            <ul className="text-sm text-industrial-400 space-y-1">
              <li>Inspect the affected bearing component</li>
              <li>Plan bearing replacement or maintenance</li>
              <li>Increase monitoring frequency</li>
              <li>Check for secondary damage</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

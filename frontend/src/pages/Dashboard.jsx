import React from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import { Activity, AlertTriangle, CheckCircle, TrendingUp, Gauge } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const StatusCard = ({ title, value, status, icon: Icon }) => (
  <div className="card">
    <div className="flex items-center justify-between mb-4">
      <span className="text-industrial-400 text-sm">{title}</span>
      <Icon className="w-5 h-5 text-industrial-500" />
    </div>
    <div className="text-2xl font-bold">{value}</div>
    {status && (
      <div className={`status-badge mt-2 ${
        status === 'healthy' ? 'status-healthy' :
        status === 'fault' ? 'status-fault' : 'status-uncertain'
      }`}>
        {status === 'healthy' ? 'HEALTHY' :
         status === 'fault' ? 'FAULT DETECTED' : 'UNCERTAIN'}
      </div>
    )}
  </div>
);

const ConfidenceBar = ({ confidence }) => (
  <div className="card">
    <div className="text-industrial-400 text-sm mb-2">Confidence</div>
    <div className="text-3xl font-bold mb-3">{(confidence * 100).toFixed(1)}%</div>
    <div className="w-full bg-industrial-700 rounded-full h-3">
      <div
        className={`h-3 rounded-full transition-all duration-500 ${
          confidence >= 0.7 ? 'bg-green-500' : 'bg-yellow-500'
        }`}
        style={{ width: `${confidence * 100}%` }}
      />
    </div>
    {confidence < 0.7 && (
      <div className="text-yellow-400 text-sm mt-2">UNCERTAIN PREDICTION</div>
    )}
  </div>
);

export default function Dashboard() {
  const { prediction, sensorData, isMonitoring, loading, history } = useMonitoring();

  const latestRecord = history.length > 0 ? history[0] : null;
  const latestSource = latestRecord?.source || null;

  const getChartData = (channelIdx) => {
    if (!sensorData) return [];
    return sensorData[channelIdx].slice(0, 200).map((value, idx) => ({
      time: idx,
      value: value
    }));
  };

  const healthStatus = prediction?.health_status || 'No Data';
  const isHealthy = healthStatus === 'Healthy';
  const isFault = healthStatus === 'Fault Detected';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          {latestSource && (
            <span className={`status-badge text-xs ${
              latestSource === 'Manual Input'
                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
            }`}>
              {latestSource}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isMonitoring ? 'bg-green-500 animate-pulse' : 'bg-industrial-500'}`} />
          <span className="text-sm text-industrial-400">
            {isMonitoring ? 'Monitoring Active' : 'Monitoring Inactive'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard
          title="Health Status"
          value={healthStatus}
          status={isHealthy ? 'healthy' : isFault ? 'fault' : 'uncertain'}
          icon={isHealthy ? CheckCircle : AlertTriangle}
        />
        <StatusCard
          title="Prediction"
          value={prediction?.prediction || '---'}
          icon={Activity}
        />
        <ConfidenceBar confidence={prediction?.confidence || 0} />
        <StatusCard
          title="Severity"
          value={prediction?.severity || '---'}
          icon={Gauge}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="chart-container">
          <h3 className="text-lg font-semibold mb-4">Vibration Signals</h3>
          <div className="grid grid-cols-2 gap-4">
            {[0, 1, 2, 3].map(idx => (
              <div key={idx} className="h-32">
                <div className="text-xs text-industrial-400 mb-1">Vibration {idx + 1}</div>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getChartData(idx)}>
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" dot={false} strokeWidth={1} />
                    <Tooltip />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container">
          <h3 className="text-lg font-semibold mb-4">Temperature & Current</h3>
          <div className="space-y-4">
            <div className="h-32">
              <div className="text-xs text-industrial-400 mb-1">Temperature A</div>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getChartData(4)}>
                  <Line type="monotone" dataKey="value" stroke="#f59e0b" dot={false} strokeWidth={1} />
                  <Tooltip />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="h-32">
              <div className="text-xs text-industrial-400 mb-1">Motor Current</div>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getChartData(6)}>
                  <Line type="monotone" dataKey="value" stroke="#10b981" dot={false} strokeWidth={1} />
                  <Tooltip />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {prediction && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-3">Maintenance Recommendation</h3>
          <div className="bg-industrial-700/50 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className={`w-6 h-6 mt-1 ${
                prediction.health_status === 'Healthy' ? 'text-green-400' : 'text-red-400'
              }`} />
              <div>
                <p className="font-medium mb-1">{prediction.fault}</p>
                <p className="text-industrial-400">{prediction.recommendation}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-industrial-800 rounded-xl p-6 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p>Analyzing sensor window...</p>
          </div>
        </div>
      )}
    </div>
  );
}

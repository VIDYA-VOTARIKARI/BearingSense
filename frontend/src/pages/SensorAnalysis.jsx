import React, { useMemo, useState } from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import { Activity, AlertTriangle, BarChart3, Brain, CheckCircle } from 'lucide-react';
import {
  BarChart, Bar, CartesianGrid, Cell, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';

const CHANNEL_NAMES = [
  'Vibration 1', 'Vibration 2', 'Vibration 3', 'Vibration 4',
  'Temperature A', 'Temperature B', 'Motor Current'
];

const CHANNEL_KEYS = [
  'vibration_1', 'vibration_2', 'vibration_3', 'vibration_4',
  'temperature_a', 'temperature_b', 'motor_current'
];

const CHANNEL_UNITS = ['m/s²', 'm/s²', 'm/s²', 'm/s²', '°C', '°C', 'A'];
const CHANNEL_COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#f59e0b', '#f97316', '#10b981'];
const NORMALIZED_WARNING_THRESHOLD = 2.5;

function finiteValues(channel) {
  return Array.isArray(channel) ? channel.map(Number).filter(Number.isFinite) : [];
}

function formatValue(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '---';
  if (Math.abs(number) >= 100) return number.toFixed(2);
  if (Math.abs(number) >= 10) return number.toFixed(3);
  return number.toFixed(4);
}

function getCurrentValue(sensorValues, sensorData, index) {
  const summaryValue = sensorValues?.[CHANNEL_KEYS[index]];
  if (summaryValue !== null && summaryValue !== undefined && Number.isFinite(Number(summaryValue))) {
    return Number(summaryValue);
  }

  const values = finiteValues(sensorData?.[index]);
  return values.length ? values[values.length - 1] : null;
}

function getStats(values) {
  if (!values.length) return { min: null, max: null, mean: null, std: null, peak: null };

  const min = Math.min(...values);
  const max = Math.max(...values);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = Math.max(0, values.reduce((sum, value) => sum + (value * value), 0) / values.length - mean * mean);
  const peak = Math.max(...values.map((value) => Math.abs(value)));

  return { min, max, mean, std: Math.sqrt(variance), peak };
}

function getChartData(channel) {
  return finiteValues(channel).slice(0, 500).map((value, index) => ({
    sample: index,
    value,
  }));
}

function getStatus(stats) {
  return stats.peak !== null && stats.peak > NORMALIZED_WARNING_THRESHOLD ? 'Warning' : 'Normal';
}

function statusClass(status) {
  return status === 'Warning' ? 'status-badge status-fault' : 'status-badge status-healthy';
}

function importanceEntries(importance) {
  return Object.entries(importance || {})
    .map(([name, value]) => ({ name, importance: Number(value) }))
    .filter((item) => Number.isFinite(item.importance))
    .sort((left, right) => right.importance - left.importance);
}

export default function SensorAnalysis() {
  const {
    sensorData,
    sensorValues,
    prediction,
    xaiData,
    monitorError,
    lastUpdated,
  } = useMonitoring();
  const [selectedChannel, setSelectedChannel] = useState(0);

  const channelData = useMemo(
    () => CHANNEL_NAMES.map((_, index) => finiteValues(sensorData?.[index])),
    [sensorData]
  );
  const stats = useMemo(() => channelData.map(getStats), [channelData]);
  const statuses = useMemo(() => stats.map(getStatus), [stats]);
  const currentValues = useMemo(
    () => CHANNEL_NAMES.map((_, index) => getCurrentValue(sensorValues, sensorData, index)),
    [sensorValues, sensorData]
  );
  const comparisonData = useMemo(
    () => CHANNEL_NAMES.map((name, index) => ({
      name,
      index,
      value: stats[index].std,
      current: currentValues[index],
      status: statuses[index],
    })),
    [currentValues, stats, statuses]
  );
  const anomalySensors = useMemo(
    () => CHANNEL_NAMES.filter((_, index) => statuses[index] === 'Warning'),
    [statuses]
  );

  const matchingXai = prediction?.prediction_id !== null
    && prediction?.prediction_id !== undefined
    && xaiData?.importance
    && String(xaiData.prediction_id) === String(prediction.prediction_id);
  const xaiChartData = matchingXai ? importanceEntries(xaiData.importance) : [];
  const mostInfluential = xaiChartData[0];

  const selectedStats = stats[selectedChannel] || {
    min: null, max: null, mean: null, std: null, peak: null,
  };
  const selectedStatus = statuses[selectedChannel] || 'Normal';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-primary-500" />
          <h1 className="text-2xl font-bold">Sensor Analysis</h1>
        </div>
        {lastUpdated && (
          <div className="text-sm text-industrial-400">
            Updated {new Date(lastUpdated).toLocaleTimeString()}
          </div>
        )}
      </div>

      {monitorError && (
        <div className="flex items-center gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          <p className="text-sm text-yellow-300">{monitorError}</p>
        </div>
      )}

      <div className="card">
        <div className="flex items-center gap-4">
          <label className="text-industrial-400">Select Sensor:</label>
          <select
            className="input"
            value={selectedChannel}
            onChange={(event) => setSelectedChannel(Number(event.target.value))}
          >
            {CHANNEL_NAMES.map((name, index) => (
              <option key={name} value={index}>{name}</option>
            ))}
          </select>
          <span className={`${statusClass(selectedStatus)} ml-auto`}>{selectedStatus}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-industrial-400 text-sm">Current Value</div>
          <div className="text-xl font-bold">{formatValue(currentValues[selectedChannel])} {CHANNEL_UNITS[selectedChannel]}</div>
        </div>
        <div className="card text-center">
          <div className="text-industrial-400 text-sm">Minimum</div>
          <div className="text-xl font-bold">{formatValue(selectedStats.min)}</div>
        </div>
        <div className="card text-center">
          <div className="text-industrial-400 text-sm">Maximum</div>
          <div className="text-xl font-bold">{formatValue(selectedStats.max)}</div>
        </div>
        <div className="card text-center">
          <div className="text-industrial-400 text-sm">Mean / Std Dev</div>
          <div className="text-xl font-bold">{formatValue(selectedStats.mean)} / {formatValue(selectedStats.std)}</div>
        </div>
      </div>

      <div className="chart-container">
        <h3 className="text-lg font-semibold mb-4">{CHANNEL_NAMES[selectedChannel]} - Window Trend</h3>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={getChartData(sensorData?.[selectedChannel])}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="sample" stroke="#64748b" label={{ value: 'Sample', position: 'bottom' }} />
              <YAxis stroke="#64748b" label={{ value: 'Model-ready amplitude', angle: -90, position: 'insideLeft' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                formatter={(value) => [Number(value).toFixed(4), 'Value']}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHANNEL_COLORS[selectedChannel]}
                dot={false}
                strokeWidth={1.5}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Sensor Comparison</h3>
          <div className="flex items-center gap-2 text-sm">
            <CheckCircle className="w-4 h-4 text-green-400" />
            <span className="text-industrial-400">Normal</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-industrial-400">Warning</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-industrial-400 text-left">
              <tr>
                <th className="pb-3">Sensor</th>
                <th className="pb-3">Current</th>
                <th className="pb-3">Mean</th>
                <th className="pb-3">Std Dev</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {comparisonData.map((item) => (
                <tr key={item.name} className="border-t border-industrial-700">
                  <td className="py-3 text-white">{item.name}</td>
                  <td className="py-3">{formatValue(item.current)} {CHANNEL_UNITS[item.index]}</td>
                  <td className="py-3">{formatValue(stats[item.index].mean)}</td>
                  <td className="py-3">{formatValue(stats[item.index].std)}</td>
                  <td className="py-3"><span className={statusClass(item.status)}>{item.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="h-56 mt-5">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} interval={0} angle={-20} textAnchor="end" height={55} />
              <YAxis stroke="#64748b" label={{ value: 'Std dev', angle: -90, position: 'insideLeft' }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {comparisonData.map((item, index) => (
                  <Cell key={item.name} fill={item.status === 'Warning' ? '#ef4444' : CHANNEL_COLORS[index]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Activity className="w-5 h-5 text-primary-500" />
          <h3 className="text-lg font-semibold">All Sensor Trends</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {CHANNEL_NAMES.map((name, index) => (
            <div key={name} className="h-36">
              <div className="flex items-center justify-between text-xs text-industrial-400 mb-1">
                <span>{name}</span>
                <span className={statuses[index] === 'Warning' ? 'text-red-400' : 'text-green-400'}>
                  {statuses[index]}
                </span>
              </div>
              <div className="text-xs text-industrial-500 mb-1">Current: {formatValue(currentValues[index])} {CHANNEL_UNITS[index]}</div>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getChartData(sensorData?.[index]).slice(0, 150)}>
                  <Line type="monotone" dataKey="value" stroke={CHANNEL_COLORS[index]} dot={false} strokeWidth={1} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <Brain className="w-5 h-5 text-primary-500" />
            <h3 className="text-lg font-semibold">Most Influential Sensor</h3>
          </div>
          {mostInfluential ? (
            <div>
              <p className="text-2xl font-bold text-primary-400">{mostInfluential.name}</p>
              <p className="text-sm text-industrial-400 mt-1">XAI importance {mostInfluential.importance.toFixed(2)}%</p>
            </div>
          ) : (
            <p className="text-industrial-400">No explanation available yet.</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="w-5 h-5 text-primary-500" />
            <h3 className="text-lg font-semibold">Basic Anomaly Indication</h3>
          </div>
          {anomalySensors.length ? (
            <p className="text-yellow-400">Warning indicated for {anomalySensors.join(', ')}.</p>
          ) : sensorData ? (
            <p className="text-green-400">No basic anomalies detected in this window.</p>
          ) : (
            <p className="text-industrial-400">No sensor data available yet.</p>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">Explainable AI Connection</h3>
            <p className="text-sm text-industrial-400 mt-1">Importance is loaded from the existing XAI result when it matches this prediction.</p>
          </div>
          <Brain className="w-5 h-5 text-primary-500" />
        </div>
        {xaiChartData.length ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={xaiChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" />
                <YAxis type="category" dataKey="name" stroke="#64748b" width={120} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }} />
                <Bar dataKey="importance" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-industrial-400">No explanation available yet.</p>
        )}
      </div>

      {!sensorData && !sensorValues && (
        <div className="card text-center text-industrial-400">
          No sensor data available. Start live monitoring to view sensor signals.
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import { History as HistoryIcon, X, Filter, Eye } from 'lucide-react';

const sourceOptions = ['All Sources', 'Manual Input', 'Live Simulation'];
const predictionOptions = ['All', 'Normal', 'BPFI', 'BPFO'];

export default function History() {
  const { dbHistory, dbHistoryCount, loadDbHistory } = useMonitoring();
  const [sourceFilter, setSourceFilter] = useState('All Sources');
  const [predictionFilter, setPredictionFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = {};
    if (sourceFilter !== 'All Sources') params.source = sourceFilter;
    if (predictionFilter !== 'All') params.prediction = predictionFilter;
    await loadDbHistory(params);
    setLoading(false);
  }, [sourceFilter, predictionFilter, loadDbHistory]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatTime = (ts) => {
    if (!ts) return '---';
    try {
      const d = new Date(ts);
      return d.toLocaleString();
    } catch {
      return ts;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <HistoryIcon className="w-6 h-6 text-primary-500" />
        <div>
          <h1 className="text-2xl font-bold">Prediction History</h1>
          <p className="text-sm text-industrial-400 mt-1">
            All predictions recorded in Supabase (Manual Input and Live Simulation).
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-industrial-400" />
          <span className="text-sm text-industrial-400 font-medium">Filters</span>
        </div>
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-xs text-industrial-400 mb-1">Source</label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="input"
            >
              {sourceOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-industrial-400 mb-1">Prediction</label>
            <select
              value={predictionFilter}
              onChange={(e) => setPredictionFilter(e.target.value)}
              className="input"
            >
              {predictionOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={loadData} className="btn btn-secondary text-sm">
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <span className="text-industrial-400">
            Records: {dbHistoryCount}
            {loading && <span className="ml-2 text-primary-400">Loading...</span>}
          </span>
        </div>

        {dbHistory.length === 0 && !loading ? (
          <div className="text-center text-industrial-400 py-8">
            <HistoryIcon className="w-12 h-12 mx-auto mb-4 text-industrial-500" />
            <p>No records found.</p>
            <p className="text-sm mt-2">
              Run a manual prediction or start live monitoring to build history.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-industrial-700">
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Timestamp</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Source</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Prediction</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Confidence</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Health</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Severity</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Fault</th>
                  <th className="text-left py-3 px-3 text-industrial-400 font-medium text-sm">Actions</th>
                </tr>
              </thead>
              <tbody>
                {dbHistory.map((record, idx) => (
                  <tr key={record.id || idx} className="border-b border-industrial-700/50 hover:bg-industrial-700/30">
                    <td className="py-3 px-3 font-mono text-sm text-industrial-300">
                      {formatTime(record.created_at)}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`status-badge text-xs ${
                        record.source === 'Manual Input'
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                      }`}>
                        {record.source}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`font-semibold ${
                        record.prediction === 'Normal' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {record.prediction}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {(record.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-3">
                      <span className={`status-badge ${
                        record.health_status === 'Healthy' ? 'status-healthy' : 'status-fault'
                      }`}>
                        {record.health_status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`status-badge ${
                        record.severity === 'Low' ? 'status-healthy' : 'status-fault'
                      }`}>
                        {record.severity}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-sm text-industrial-300 max-w-[200px] truncate">
                      {record.fault}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => setSelectedRecord(record)}
                        className="text-primary-400 hover:text-primary-300 transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-industrial-800 rounded-xl border border-industrial-700 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-industrial-700">
              <h2 className="text-lg font-bold">Prediction Details</h2>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-industrial-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Source */}
              <div className="flex justify-between items-center py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Source</span>
                <span className={`status-badge text-xs ${
                  selectedRecord.source === 'Manual Input'
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                }`}>
                  {selectedRecord.source}
                </span>
              </div>

              {/* Timestamp */}
              <div className="flex justify-between items-center py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Timestamp</span>
                <span className="text-white text-sm font-mono">{formatTime(selectedRecord.created_at)}</span>
              </div>

              {/* Prediction */}
              <div className="flex justify-between items-center py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Prediction</span>
                <span className={`text-lg font-bold ${
                  selectedRecord.prediction === 'Normal' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {selectedRecord.prediction}
                </span>
              </div>

              {/* Confidence */}
              <div className="flex justify-between items-center py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Confidence</span>
                <span className="text-white font-bold">{(selectedRecord.confidence * 100).toFixed(1)}%</span>
              </div>

              {/* Health */}
              <div className="flex justify-between items-center py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Health Status</span>
                <span className={`status-badge ${
                  selectedRecord.health_status === 'Healthy' ? 'status-healthy' : 'status-fault'
                }`}>
                  {selectedRecord.health_status}
                </span>
              </div>

              {/* Severity */}
              <div className="flex justify-between items-center py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Severity</span>
                <span className={`status-badge ${
                  selectedRecord.severity === 'Low' ? 'status-healthy' : 'status-fault'
                }`}>
                  {selectedRecord.severity}
                </span>
              </div>

              {/* Fault */}
              <div className="py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400 text-sm block mb-1">Fault</span>
                <p className="text-white text-sm">{selectedRecord.fault}</p>
              </div>

              {/* Recommendation */}
              <div className="py-2 bg-industrial-700/50 rounded-lg px-4">
                <span className="text-industrial-400 text-sm block mb-1">Recommendation</span>
                <p className="text-white text-sm">{selectedRecord.recommendation}</p>
              </div>

              {/* Probabilities */}
              <div className="py-2">
                <span className="text-industrial-400 text-sm block mb-3">Class Probabilities</span>
                <div className="space-y-2">
                  {[
                    { name: 'Normal', val: selectedRecord.normal_probability },
                    { name: 'BPFI', val: selectedRecord.bpfi_probability },
                    { name: 'BPFO', val: selectedRecord.bpfo_probability },
                  ].map((p) => (
                    <div key={p.name}>
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-sm ${p.name === selectedRecord.prediction ? 'font-bold text-white' : 'text-industrial-400'}`}>
                          {p.name}
                        </span>
                        <span className={`text-sm ${p.name === selectedRecord.prediction ? 'font-bold text-white' : 'text-industrial-400'}`}>
                          {(p.val * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-industrial-700 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-all duration-500 ${
                            p.name === selectedRecord.prediction ? 'bg-primary-500' : 'bg-industrial-500'
                          }`}
                          style={{ width: `${p.val * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Experiment info */}
              <div className="flex justify-between items-center py-2 border-t border-industrial-700/50">
                <span className="text-industrial-400 text-sm">Experiment</span>
                <span className="text-white text-sm">{selectedRecord.experiment_name}</span>
              </div>
              {selectedRecord.window_index !== null && selectedRecord.window_index !== undefined && (
                <div className="flex justify-between items-center py-2 border-t border-industrial-700/50">
                  <span className="text-industrial-400 text-sm">Window Index</span>
                  <span className="text-white text-sm">{selectedRecord.window_index}</span>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-industrial-700">
              <button
                onClick={() => setSelectedRecord(null)}
                className="btn btn-secondary w-full"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

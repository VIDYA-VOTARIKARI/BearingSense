import React, { useEffect } from 'react';
import { useMonitoring } from '../hooks/useMonitoring';
import { Brain, RefreshCw, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Explainability() {
  const {
    prediction,
    xaiData,
    explaining,
    xaiError,
    explainCurrent,
    loadLatestExplain,
  } = useMonitoring();

  useEffect(() => {
    loadLatestExplain();
  }, [loadLatestExplain]);

  const chartData = xaiData?.importance
    ? Object.entries(xaiData.importance)
      .map(([name, value]) => ({ name, importance: Number(value) }))
      .filter((item) => Number.isFinite(item.importance))
    : [];

  const confidencePct = xaiData?.confidence !== null && xaiData?.confidence !== undefined
    ? (xaiData.confidence * 100).toFixed(1)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="w-6 h-6 text-primary-500" />
          <h1 className="text-2xl font-bold">Explainability</h1>
        </div>
        <button
          onClick={() => explainCurrent()}
          disabled={explaining || !prediction?.prediction_id}
          className="btn btn-primary flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${explaining ? 'animate-spin' : ''}`} />
          {explaining ? 'Generating...' : 'Explain Prediction'}
        </button>
      </div>

      {explaining && (
        <div className="card flex items-center justify-center gap-3 py-8">
          <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-industrial-300">Generating explanation...</p>
        </div>
      )}

      {xaiError && (
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <p className="text-sm text-red-400">{xaiError}</p>
        </div>
      )}

      {!explaining && !xaiData && !xaiError && (
        <div className="card text-center text-industrial-400">
          <Brain className="w-12 h-12 mx-auto mb-4 text-industrial-500" />
          <p>No explanation available yet.</p>
          <p className="text-sm mt-2">Start monitoring and click "Explain Prediction" to see feature importance.</p>
        </div>
      )}

      {!explaining && xaiData && (
        <>
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              Why did the model predict <span className="text-primary-400">{xaiData.prediction}</span>?
            </h3>

            <div className="mb-6">
              <div className="flex flex-wrap items-center gap-4 text-sm text-industrial-400">
                <span>Method: <span className="text-white">{xaiData.method}</span></span>
                <span>Steps: <span className="text-white">{xaiData.steps}</span></span>
                {confidencePct !== null && (
                  <span>Confidence: <span className="text-white">{confidencePct}%</span></span>
                )}
                {xaiData.prediction_id && (
                  <span>Prediction ID: <span className="text-white">{xaiData.prediction_id}</span></span>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {chartData.map((item) => (
                <div key={item.name} className="flex items-center gap-4">
                  <span className="w-32 text-sm text-industrial-400">{item.name}</span>
                  <div className="flex-1">
                    <div className="w-full bg-industrial-700 rounded-full h-6">
                      <div
                        className="h-6 rounded-full bg-primary-500 flex items-center justify-end pr-2 transition-all duration-500"
                        style={{ width: `${Math.max(Math.min(item.importance, 100), 14)}%` }}
                      >
                        <span className="text-xs font-medium">{item.importance.toFixed(2)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Channel Importance Visualization</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#64748b" label={{ value: 'Importance (%)', position: 'bottom' }} domain={[0, 100]} />
                  <YAxis type="category" dataKey="name" stroke="#64748b" width={120} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                    formatter={(value) => [`${value.toFixed(2)}%`, 'Importance']}
                  />
                  <Bar dataKey="importance" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">About Integrated Gradients</h3>
            <p className="text-industrial-400 text-sm leading-relaxed">
              Integrated Gradients is an explainability method that attributes the prediction to input features
              by integrating the gradients of the output with respect to the input along a path from a baseline
              (typically zero) to the actual input. This method satisfies key axioms of attribution:
              Sensitivity and Implementation Invariance.
            </p>
            <p className="text-industrial-500 text-sm leading-relaxed mt-3">
              The importance percentages shown here are model attribution / feature importance values. They indicate
              how much each sensor channel contributed to the model's decision and do not prove causal relationships.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
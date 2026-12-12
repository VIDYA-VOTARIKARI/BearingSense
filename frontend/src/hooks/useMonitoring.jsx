import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import * as api from '../services/api';

const MonitoringContext = createContext(null);
const MONITORING_INTERVAL = 1000;

function getErrorMessage(error, fallback) {
  return error?.message || fallback;
}

function getExperimentList(payload) {
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload?.experiments) ? payload.experiments : [];
}

export function MonitoringProvider({ children }) {
  const [prediction, setPredictionState] = useState(null);
  const [sensorData, setSensorData] = useState(null);
  const [sensorValues, setSensorValues] = useState(null);
  const [xaiData, setXaiData] = useState(null);
  const [history, setHistory] = useState([]);
  const [dbHistory, setDbHistory] = useState([]);
  const [dbHistoryCount, setDbHistoryCount] = useState(0);
  const [experiments, setExperiments] = useState([]);
  const [selectedExperiment, setSelectedExperiment] = useState(null);
  const [currentWindow, setCurrentWindow] = useState(0);
  const [totalWindows, setTotalWindows] = useState(0);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [backendStatus, setBackendStatus] = useState('disconnected');
  const [loading, setLoading] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [xaiError, setXaiError] = useState(null);
  const [monitorError, setMonitorError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const intervalRef = useRef(null);
  const requestInFlightRef = useRef(null);
  const monitoringRunRef = useRef(0);
  const predictionRef = useRef(null);

  const checkBackend = useCallback(async () => {
    try {
      await api.checkHealth();
      setBackendStatus('connected');
    } catch {
      setBackendStatus('disconnected');
    }
  }, []);

  const loadExperiments = useCallback(async () => {
    try {
      const payload = await api.listExperiments();
      const list = getExperimentList(payload);
      setExperiments(list);
      setSelectedExperiment((current) => (
        current && list.some((experiment) => experiment.name === current) ? current : null
      ));
    } catch (error) {
      setMonitorError(getErrorMessage(error, 'Failed to load monitoring experiments.'));
    }
  }, []);

  const selectExp = useCallback((name) => {
    setSelectedExperiment(name);
    setCurrentWindow(0);
    setMonitorError(null);
  }, []);

  const applySnapshot = useCallback((snapshot, addToHistory = true) => {
    if (!snapshot?.prediction) return false;

    const windowData = Array.isArray(snapshot.window)
      ? snapshot.window
      : Array.isArray(snapshot.data)
        ? snapshot.data
        : null;
    const nextId = snapshot.prediction_id ?? null;
    const previousId = predictionRef.current?.prediction_id ?? null;
    const timestamp = snapshot.timestamp || new Date().toISOString();
    const nextPrediction = {
      prediction: snapshot.prediction,
      confidence: snapshot.confidence,
      probabilities: snapshot.probabilities || {},
      health_status: snapshot.health_status,
      severity: snapshot.severity,
      fault: snapshot.fault,
      recommendation: snapshot.recommendation,
      prediction_id: nextId,
      experiment_name: snapshot.experiment_name,
      window_index: snapshot.window_index,
      source: 'Live Simulation',
      persisted: snapshot.persisted,
      persistence_error: snapshot.persistence_error,
      timestamp,
    };

    if (previousId !== nextId || previousId === null || nextId === null) {
      setXaiData(null);
      setXaiError(null);
    }

    predictionRef.current = nextPrediction;
    setPredictionState(nextPrediction);
    setSensorData(windowData);
    setSensorValues(snapshot.sensor_values || null);
    setCurrentWindow(snapshot.window_index ?? 0);
    setTotalWindows(snapshot.total_windows || 0);
    setLastUpdated(timestamp);
    setMonitorError(snapshot.persistence_error || null);

    if (addToHistory) {
      setHistory((previous) => [{
        timestamp: new Date(timestamp).toLocaleTimeString(),
        experiment: snapshot.experiment_name,
        window: snapshot.window_index,
        prediction: snapshot.prediction,
        confidence: snapshot.confidence,
        health: snapshot.health_status,
        severity: snapshot.severity,
        prediction_id: nextId,
        source: 'Live Simulation',
      }, ...previous].slice(0, 100));
    }

    return true;
  }, []);

  const fetchNextWindow = useCallback(async () => {
    if (requestInFlightRef.current) return null;

    const controller = new AbortController();
    requestInFlightRef.current = controller;
    const runId = monitoringRunRef.current;
    setLoading(true);

    try {
      const snapshot = await api.getNextWindow(selectedExperiment, controller.signal);
      if (runId !== monitoringRunRef.current) return null;
      if (!applySnapshot(snapshot)) {
        throw new Error('The backend returned no prediction for this sensor window.');
      }
      return snapshot;
    } catch (error) {
      if (error?.name !== 'AbortError' && runId === monitoringRunRef.current) {
        setMonitorError(getErrorMessage(error, 'Failed to retrieve the next sensor window.'));
      }
      return null;
    } finally {
      if (requestInFlightRef.current === controller) {
        requestInFlightRef.current = null;
      }
      if (runId === monitoringRunRef.current) {
        setLoading(false);
      }
    }
  }, [applySnapshot, selectedExperiment]);

  useEffect(() => {
    checkBackend();
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, [checkBackend]);

  useEffect(() => {
    loadExperiments();
  }, [loadExperiments]);

  useEffect(() => {
    if (!isMonitoring || isPaused) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return undefined;
    }

    intervalRef.current = setInterval(() => {
      fetchNextWindow();
    }, MONITORING_INTERVAL);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [isMonitoring, isPaused, fetchNextWindow]);

  const startMonitoring = useCallback(async () => {
    const runId = ++monitoringRunRef.current;
    setIsPaused(false);
    setLoading(true);
    setMonitorError(null);

    try {
      await api.resetSimulation();
    } catch (error) {
      if (runId === monitoringRunRef.current) {
        setMonitorError(getErrorMessage(error, 'Failed to reset the monitoring stream.'));
      }
    }

    if (runId !== monitoringRunRef.current) return;
    setIsMonitoring(true);
    await fetchNextWindow();
  }, [fetchNextWindow]);

  const pauseMonitoring = useCallback(() => {
    setIsPaused(true);
  }, []);

  const resumeMonitoring = useCallback(() => {
    setIsPaused(false);
  }, []);

  const stopMonitoring = useCallback(() => {
    monitoringRunRef.current += 1;
    requestInFlightRef.current?.abort();
    requestInFlightRef.current = null;
    setIsMonitoring(false);
    setIsPaused(false);
    setLoading(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const restartMonitoring = useCallback(async () => {
    const runId = ++monitoringRunRef.current;
    requestInFlightRef.current?.abort();
    requestInFlightRef.current = null;
    setLoading(true);
    setIsMonitoring(false);
    setIsPaused(false);
    setCurrentWindow(0);
    setTotalWindows(0);
    setSensorData(null);
    setSensorValues(null);
    setPredictionState(null);
    predictionRef.current = null;
    setXaiData(null);
    setXaiError(null);
    setMonitorError(null);

    try {
      await api.resetSimulation();
    } catch (error) {
      if (runId === monitoringRunRef.current) {
        setMonitorError(getErrorMessage(error, 'Failed to reset the monitoring stream.'));
      }
    }

    if (runId !== monitoringRunRef.current) return;
    setIsMonitoring(true);
    await fetchNextWindow();
  }, [fetchNextWindow]);

  const explainCurrent = useCallback(async () => {
    const currentPrediction = predictionRef.current;
    if (!currentPrediction?.prediction_id) {
      setXaiError('No explanation available yet.');
      return;
    }

    setExplaining(true);
    setXaiError(null);
    try {
      const result = await api.explainPrediction(currentPrediction.prediction_id);
      if (result?.importance && String(result.prediction_id) === String(currentPrediction.prediction_id)) {
        setXaiData(result);
      } else if (String(result?.prediction_id) === String(currentPrediction.prediction_id)) {
        setXaiError('No explanation available yet.');
      } else {
        setXaiError('The explanation does not match the current prediction.');
      }
    } catch (error) {
      setXaiError(getErrorMessage(error, 'Failed to generate explanation.'));
    } finally {
      setExplaining(false);
    }
  }, []);

  const loadLatestExplain = useCallback(async () => {
    try {
      const result = await api.fetchLatestExplanation();
      const currentId = predictionRef.current?.prediction_id;
      if (result?.importance && currentId !== null && currentId !== undefined
        && String(result.prediction_id) === String(currentId)) {
        setXaiData(result);
      } else {
        setXaiData(null);
      }
    } catch {
      setXaiData(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const hydrateLatestState = async () => {
      try {
        const snapshot = await api.fetchLatestSimulation();
        if (active && snapshot?.prediction) {
          applySnapshot(snapshot, false);
          await loadLatestExplain();
        }
      } catch {
        if (active) setMonitorError(null);
      }
    };

    hydrateLatestState();

    return () => {
      active = false;
    };
  }, [applySnapshot, loadLatestExplain]);

  const loadDbHistory = useCallback(async (params = {}) => {
    try {
      const data = await api.fetchHistory(params);
      setDbHistory(data.records || []);
      setDbHistoryCount(data.count || 0);
    } catch (error) {
      setMonitorError(getErrorMessage(error, 'Failed to load prediction history.'));
    }
  }, []);

  const addManualRecord = useCallback((record) => {
    setHistory((previous) => [record, ...previous].slice(0, 100));
  }, []);

  const setPrediction = useCallback((nextPrediction) => {
    setPredictionState(nextPrediction);
    predictionRef.current = nextPrediction;
    setXaiData(null);
    setXaiError(null);
    if (nextPrediction?.source === 'Manual Input') {
      setSensorData(null);
      setSensorValues(nextPrediction.sensor_values || null);
      setCurrentWindow(0);
      setTotalWindows(0);
      setLastUpdated(nextPrediction.timestamp || new Date().toISOString());
    }
  }, []);

  const value = {
    prediction, sensorData, sensorValues, xaiData, history, dbHistory, dbHistoryCount,
    experiments, selectedExperiment, currentWindow, totalWindows,
    isMonitoring, isPaused, backendStatus, loading,
    explaining, xaiError, monitorError, lastUpdated,
    loadExperiments, selectExp, fetchNextWindow,
    startMonitoring, pauseMonitoring, resumeMonitoring, stopMonitoring, restartMonitoring,
    explainCurrent, loadLatestExplain, setPrediction, setSensorData, setXaiData,
    loadDbHistory, addManualRecord,
  };

  return (
    <MonitoringContext.Provider value={value}>
      {children}
    </MonitoringContext.Provider>
  );
}

export function useMonitoring() {
  const context = useContext(MonitoringContext);
  if (!context) {
    throw new Error('useMonitoring must be used within MonitoringProvider');
  }
  return context;
}

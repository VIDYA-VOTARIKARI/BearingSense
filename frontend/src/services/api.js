const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    const detail = data?.detail;
    const message = typeof detail === 'string'
      ? detail
      : detail
        ? JSON.stringify(detail)
        : `HTTP error ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export async function checkHealth() {
  return fetchAPI('/health');
}

export async function predictSensorWindow(window) {
  return fetchAPI('/predict', {
    method: 'POST',
    body: JSON.stringify({ window }),
  });
}

export async function explainPrediction(predictionId = null) {
  return fetchAPI('/explain', {
    method: 'POST',
    body: JSON.stringify({ prediction_id: predictionId }),
  });
}

export async function fetchLatestExplanation() {
  return fetchAPI('/explain/latest');
}

export async function listExperiments() {
  return fetchAPI('/experiments');
}

export async function getNextWindow(experimentName = null, signal) {
  const query = experimentName
    ? `?experiment_name=${encodeURIComponent(experimentName)}`
    : '';
  return fetchAPI(`/simulate/next${query}`, { signal });
}

export async function resetSimulation() {
  return fetchAPI('/simulate/reset', { method: 'POST' });
}

export async function fetchLatestSimulation() {
  return fetchAPI('/simulate/latest');
}

export async function manualPredict(values) {
  return fetchAPI('/manual-predict', {
    method: 'POST',
    body: JSON.stringify(values),
  });
}

export async function fetchHistory(params = {}) {
  const query = new URLSearchParams();
  if (params.source) query.set('source', params.source);
  if (params.prediction) query.set('prediction', params.prediction);
  if (params.limit) query.set('limit', String(params.limit));
  if (params.offset) query.set('offset', String(params.offset));
  const qs = query.toString();
  return fetchAPI(`/history${qs ? '?' + qs : ''}`);
}

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import LiveMonitoring from './pages/LiveMonitoring';
import SensorAnalysis from './pages/SensorAnalysis';
import FaultDiagnosis from './pages/FaultDiagnosis';
import Explainability from './pages/Explainability';
import Maintenance from './pages/Maintenance';
import History from './pages/History';
import ModelInfo from './pages/ModelInfo';
import ManualInput from './pages/ManualInput';
import { MonitoringProvider } from './hooks/useMonitoring';

function App() {
  return (
    <MonitoringProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live" element={<LiveMonitoring />} />
            <Route path="/sensors" element={<SensorAnalysis />} />
            <Route path="/diagnosis" element={<FaultDiagnosis />} />
            <Route path="/explainability" element={<Explainability />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/history" element={<History />} />
            <Route path="/model" element={<ModelInfo />} />
            <Route path="/manual" element={<ManualInput />} />
          </Routes>
        </Layout>
      </Router>
    </MonitoringProvider>
  );
}

export default App;

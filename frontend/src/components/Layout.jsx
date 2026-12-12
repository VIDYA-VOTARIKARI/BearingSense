import React from 'react';
import { NavLink } from 'react-router-dom';
import { useMonitoring } from '../hooks/useMonitoring';
import {
  LayoutDashboard, Radio, BarChart3, AlertTriangle,
  Brain, Wrench, History, Cpu, Activity, Keyboard
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/live', label: 'Live Monitoring', icon: Radio },
  { path: '/sensors', label: 'Sensor Analysis', icon: BarChart3 },
  { path: '/diagnosis', label: 'Fault Diagnosis', icon: AlertTriangle },
  { path: '/explainability', label: 'Explainability', icon: Brain },
  { path: '/maintenance', label: 'Maintenance', icon: Wrench },
  { path: '/history', label: 'History', icon: History },
  { path: '/model', label: 'Model Information', icon: Cpu },
  { path: '/manual', label: 'Manual Input', icon: Keyboard },
];

export default function Layout({ children }) {
  const { backendStatus, isMonitoring } = useMonitoring();

  return (
    <div className="flex h-screen bg-industrial-900">
      <aside className="w-64 bg-industrial-800 border-r border-industrial-700 flex flex-col">
        <div className="p-6 border-b border-industrial-700">
          <div className="flex items-center gap-3">
            <Activity className="w-8 h-8 text-primary-500" />
            <div>
              <h1 className="text-xl font-bold text-white">BearingSense</h1>
              <p className="text-xs text-industrial-400">Smart Fault Detection</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
                    : 'text-industrial-400 hover:bg-industrial-700 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-industrial-700">
          <div className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${
              backendStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <span className="text-industrial-400">
              {backendStatus === 'connected' ? 'Backend Connected' : 'Backend Disconnected'}
            </span>
          </div>
          {isMonitoring && (
            <div className="flex items-center gap-2 text-sm mt-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-green-400">Monitoring Active</span>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}

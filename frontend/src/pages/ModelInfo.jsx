import React from 'react';
import { Cpu, Info, BarChart } from 'lucide-react';

export default function ModelInfo() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Cpu className="w-6 h-6 text-primary-500" />
        <h1 className="text-2xl font-bold">Model Information</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Info className="w-5 h-5 text-primary-400" />
            Model Details
          </h3>
          <div className="space-y-3">
            {[
              ['Model Architecture', 'Hybrid CNN-Transformer'],
              ['Framework', 'PyTorch'],
              ['Input Channels', '7'],
              ['Window Size', '4096 samples'],
              ['Sampling Rate', '25,600 Hz'],
              ['Number of Classes', '3'],
              ['Parameters', '392,387'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-2 border-b border-industrial-700/50">
                <span className="text-industrial-400">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Architecture</h3>
          <div className="bg-industrial-700/50 rounded-lg p-4 font-mono text-sm space-y-2">
            <div className="text-primary-400">Input: 7 x 4096</div>
            <div className="text-industrial-400">|</div>
            <div>Conv1D: 7 → 32</div>
            <div>Conv1D: 32 → 64</div>
            <div>Conv1D: 64 → 128</div>
            <div className="text-industrial-400">|</div>
            <div className="text-primary-400">Transformer Encoder</div>
            <div className="text-industrial-400">|</div>
            <div>Global Average Pooling</div>
            <div>Fully Connected Layer</div>
            <div className="text-industrial-400">|</div>
            <div className="text-primary-400">Output: 3 classes</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <BarChart className="w-5 h-5 text-primary-400" />
          Test Performance
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            ['Test Accuracy', '99.41%'],
            ['Macro Precision', '99.13%'],
            ['Macro Recall', '99.64%'],
            ['Macro F1', '99.38%'],
          ].map(([label, value]) => (
            <div key={label} className="text-center p-4 bg-industrial-700/30 rounded-lg">
              <div className="text-industrial-400 text-sm">{label}</div>
              <div className="text-2xl font-bold text-primary-400 mt-1">{value}</div>
            </div>
          ))}
        </div>

        <h4 className="font-semibold mb-3">Confusion Matrix</h4>
        <div className="overflow-x-auto">
          <table className="w-full max-w-lg">
            <thead>
              <tr>
                <th className="py-2 px-4 text-industrial-400 text-sm border-b border-industrial-700"></th>
                <th className="py-2 px-4 text-industrial-400 text-sm border-b border-industrial-700 text-center">Normal</th>
                <th className="py-2 px-4 text-industrial-400 text-sm border-b border-industrial-700 text-center">BPFI</th>
                <th className="py-2 px-4 text-industrial-400 text-sm border-b border-industrial-700 text-center">BPFO</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Normal', 3709, 40, 0],
                ['BPFI', 0, 1498, 0],
                ['BPFO', 0, 0, 1498],
              ].map(([label, ...values]) => (
                <tr key={label}>
                  <td className="py-2 px-4 font-medium border-b border-industrial-700/50">{label}</td>
                  {values.map((val, idx) => (
                    <td
                      key={idx}
                      className={`py-2 px-4 text-center border-b border-industrial-700/50 ${
                        val === Math.max(...values) ? 'text-green-400 font-bold' : 'text-industrial-400'
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Channel Configuration</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            'Vibration 1', 'Vibration 2', 'Vibration 3', 'Vibration 4',
            'Temperature A', 'Temperature B', 'Motor Current'
          ].map((channel, idx) => (
            <div key={channel} className="p-3 bg-industrial-700/30 rounded-lg">
              <div className="text-sm font-medium">{channel}</div>
              <div className="text-xs text-industrial-400">Channel {idx + 1}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card border border-yellow-500/30 bg-yellow-500/5">
        <h3 className="text-lg font-semibold mb-2 text-yellow-400">Dataset Transparency</h3>
        <p className="text-sm text-industrial-400 leading-relaxed">
          BearingSense uses the KAIST rotating-machine bearing dataset for model development and
          historical-data simulation. The target application is traction motor bearing monitoring.
          Physical traction-motor sensors are not directly connected in the current prototype.
        </p>
        <p className="text-sm text-industrial-400 leading-relaxed mt-2">
          The Hybrid CNN-Transformer achieved 99.41% accuracy on the held-out KAIST rotating-machine
          bearing test set for Normal, BPFI, and BPFO classification.
        </p>
      </div>
    </div>
  );
}

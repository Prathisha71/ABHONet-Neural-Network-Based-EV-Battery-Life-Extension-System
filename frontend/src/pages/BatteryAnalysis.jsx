import React, { useState } from 'react';
import axios from 'axios';
import { Brain, Sliders, Zap, ShieldAlert, Cpu, Heart, CheckCircle2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import GaugeChart from '../components/GaugeChart';

export default function BatteryAnalysis() {
  // Slider states
  const [voltage, setVoltage] = useState(3.7);
  const [current, setCurrent] = useState(-1.5);
  const [temperature, setTemperature] = useState(25);
  const [cycle, setCycle] = useState(1);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePredict = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      const res = await axios.post('http://127.0.0.1:5000/api/predict', {
        voltage: parseFloat(voltage),
        current: parseFloat(current),
        temperature: parseFloat(temperature),
        cycle: parseInt(cycle)
      });
      
      setResult(res.data);
    } catch (err) {
      console.error(err);
      setError("Prediction failed. Make sure Flask ML server is active.");
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadgeColor = (priority) => {
    if (priority === 'high') return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
    if (priority === 'medium') return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
    return 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400';
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-black text-white tracking-tight flex items-center space-x-2">
          <Brain className="w-8 h-8 text-cyan-400 mr-2" />
          Battery Health Prediction
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">
          Execute real-time machine learning predictions of battery State of Charge (SoC) and State of Health (SoH).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sliders Input Panel */}
        <GlassCard>
          <div className="flex items-center space-x-2.5 mb-6">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Interactive BMS Parameters</h2>
          </div>

          <form onSubmit={handlePredict} className="space-y-6">
            {/* Voltage */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium">Cell Voltage (V)</label>
                <span className="text-cyan-400 font-bold font-mono">{voltage} V</span>
              </div>
              <input
                type="range"
                min="2.5"
                max="4.2"
                step="0.05"
                value={voltage}
                onChange={(e) => setVoltage(e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                <span>2.5V (Discharged)</span>
                <span>4.2V (Charged)</span>
              </div>
            </div>

            {/* Current */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium">Load Current (A)</label>
                <span className="text-cyan-400 font-bold font-mono">{current} A</span>
              </div>
              <input
                type="range"
                min="-3.0"
                max="2.0"
                step="0.1"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                <span>-3.0A (Heavy Discharge)</span>
                <span>+2.0A (Regen/Charge)</span>
              </div>
            </div>

            {/* Temperature */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium">Cell Temperature (°C)</label>
                <span className="text-cyan-400 font-bold font-mono">{temperature} °C</span>
              </div>
              <input
                type="range"
                min="0"
                max="65"
                step="1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                <span>0°C (Cold)</span>
                <span>65°C (Critical Hot)</span>
              </div>
            </div>

            {/* Cycles */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-slate-300 font-medium">Charge Cycles</label>
                <span className="text-cyan-400 font-bold font-mono">{cycle} Cycles</span>
              </div>
              <input
                type="range"
                min="1"
                max="500"
                step="1"
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                <span>1 cycle</span>
                <span>500 cycles</span>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-purple-600 hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] text-white font-bold rounded-xl transition-all duration-300 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Cpu className="w-5 h-5 animate-spin" />
                  <span>Computing Neural Networks...</span>
                </>
              ) : (
                <>
                  <Brain className="w-5 h-5" />
                  <span>Analyze Battery telemetry</span>
                </>
              )}
            </button>
          </form>
          {error && <p className="text-rose-400 text-sm font-medium mt-4 text-center">{error}</p>}
        </GlassCard>

        {/* Prediction Results Panel */}
        <GlassCard className="flex flex-col justify-between">
          {!result ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
              <Cpu className="w-12 h-12 text-slate-600 animate-pulse" />
              <h3 className="text-lg font-bold text-slate-400">Waiting for BMS Input</h3>
              <p className="text-slate-500 text-sm max-w-xs">
                Adjust the sliding parameters on the left and run analysis to fetch neural network core predictions.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Gauges */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col items-center">
                  <GaugeChart value={result.soc * 100} title="Predicted SoC" unit="%" />
                </div>
                <div className="flex flex-col items-center">
                  <GaugeChart value={result.soh * 100} title="Predicted SoH" unit="%" />
                </div>
              </div>

              {/* Status Indicator */}
              <div className="border-t border-b border-white/5 py-4 flex justify-between items-center">
                <span className="text-slate-400 text-sm font-medium">BMS Risk Classification:</span>
                <span
                  className={`px-3 py-1 rounded-full border text-xs font-bold ${
                    result.risk_level === 'Critical'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                      : result.risk_level === 'Warning'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  }`}
                >
                  {result.risk_level}
                </span>
              </div>

              {/* Alerts */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">System Alerts</span>
                {result.alerts.map((alert, idx) => (
                  <div key={idx} className="flex items-start space-x-2 bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                    {alert.includes('CRITICAL') ? (
                      <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    ) : alert.includes('WARNING') ? (
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    )}
                    <span className="text-xs text-slate-300 font-medium">{alert}</span>
                  </div>
                ))}
              </div>

              {/* Recommendations */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">AI Intelligent Advices</span>
                {result.recommendations.map((rec, idx) => (
                  <div key={idx} className="bg-slate-950/60 border border-white/5 p-3.5 rounded-xl space-y-1 hover:border-cyan-500/20 transition-all duration-300">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-white">{rec.title}</span>
                      <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded border ${getPriorityBadgeColor(rec.priority)}`}>
                        {rec.priority} priority
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium">{rec.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}

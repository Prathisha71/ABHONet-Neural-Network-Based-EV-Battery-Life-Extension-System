import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import { TrendingUp, ShieldAlert, Cpu, RefreshCw, Milestone, CalendarClock } from 'lucide-react';
import GlassCard from '../components/GlassCard';

export default function Forecast() {
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchForecast = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://127.0.0.1:5000/api/degradation-forecast');
      setForecastData(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to generate battery health forecast. Verify Python ML server is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, []);

  if (loading && !forecastData) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-slate-400 font-medium">Computing Future Battery Degradation Curves...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
        <ShieldAlert className="w-16 h-16 text-rose-500 animate-pulse" />
        <h2 className="text-2xl font-bold text-white">Forecast Model Offline</h2>
        <p className="text-slate-400 max-w-md">{error}</p>
        <button
          onClick={fetchForecast}
          className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold rounded-xl"
        >
          Retry Forecast
        </button>
      </div>
    );
  }

  const { forecast, trend_slope, failure_probability, eol_cycle } = forecastData;

  // Split historical and projected for cleaner rendering if desired, 
  // or render them in a single line chart with distinct colors
  const chartData = forecast.map((f) => ({
    cycle: f.cycle,
    historicalSoH: f.type === 'historical' ? Math.round(f.soh * 1000) / 10 : null,
    projectedSoH: f.type === 'projected' ? Math.round(f.soh * 1000) / 10 : null
  }));

  const getFailureRiskBadge = (prob) => {
    if (prob > 75) return 'text-rose-500';
    if (prob > 25) return 'text-amber-500';
    return 'text-emerald-400';
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center space-x-2">
            <TrendingUp className="w-8 h-8 text-cyan-400 mr-2" />
            Health Forecasting
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Exponential aging projection models predicting SOH capacity limits over charging cycles.</p>
        </div>
        <button
          onClick={fetchForecast}
          className="p-3 bg-slate-900 border border-white/5 rounded-xl hover:border-cyan-500/30 text-slate-400 hover:text-white"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Forecaster metrics dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Health Loss Rate</span>
          <p className="text-2xl font-black text-white mt-2">{(Math.abs(trend_slope) * 100).toFixed(4)}%</p>
          <p className="text-xs text-slate-500 mt-1">Degradation slope per cycle.</p>
        </GlassCard>

        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Estimated EOL Cycle</span>
          <p className="text-2xl font-black text-cyan-400 mt-2">{eol_cycle} cycles</p>
          <p className="text-xs text-slate-500 mt-1">Expected SOH hit at 70% threshold.</p>
        </GlassCard>

        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Failure Probability</span>
          <p className={`text-2xl font-black mt-2 ${getFailureRiskBadge(failure_probability)}`}>{failure_probability}%</p>
          <p className="text-xs text-slate-500 mt-1">Active degradation failure risk.</p>
        </GlassCard>

        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Remaining cycles</span>
          <p className="text-2xl font-black text-purple-400 mt-2">{Math.max(0, eol_cycle - (forecast[forecast.length - 51]?.cycle || 0))} cycles</p>
          <p className="text-xs text-slate-500 mt-1">Remaining useful life cycles.</p>
        </GlassCard>
      </div>

      {/* Futuristic Area/Line Forecasting chart */}
      <GlassCard className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-lg font-bold text-white">State of Health (SOH) Degradation Forecast</h2>
            <p className="text-xs text-slate-500 mt-0.5">Cell health projection displaying transition from active logs to ML curve projections.</p>
          </div>
          <div className="flex items-center space-x-4 text-xs font-semibold">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 bg-cyan-500 rounded-full" />
              <span className="text-slate-300">Historical SOH</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 bg-purple-500 rounded-full border border-dashed border-purple-500" />
              <span className="text-slate-300">Projected SOH</span>
            </div>
          </div>
        </div>

        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="cycle" stroke="#475569" fontSize={11} tickLine={false} label={{ value: 'Charge/Discharge Cycles', position: 'bottom', fill: '#475569', fontSize: 10, offset: 5 }} />
              <YAxis stroke="#475569" fontSize={11} tickLine={false} domain={[60, 100]} label={{ value: 'State of Health (SOH %)', angle: -90, position: 'left', fill: '#475569', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <ReferenceLine y={70} stroke="#f43f5e" strokeWidth={1} strokeDasharray="5 5" label={{ value: 'EOL Limit (70% SOH)', fill: '#f43f5e', fontSize: 10, position: 'top' }} />
              <Line type="monotone" dataKey="historicalSoH" stroke="#06b6d4" strokeWidth={2.5} dot={false} name="Historical SOH" connectNulls />
              <Line type="monotone" dataKey="projectedSoH" stroke="#a855f7" strokeWidth={2.5} strokeDasharray="5 5" dot={false} name="Projected SOH" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Intelligent Prognostics report */}
      <GlassCard className="p-6">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center">
          <CalendarClock className="w-5 h-5 text-cyan-400 mr-2" />
          Prognostic Analysis & AI Interpretation
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-300">
          <div className="space-y-4">
            <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-1">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Health Projection Summary</span>
              <p className="leading-relaxed font-medium">
                The battery pack exhibits a linear degradation coefficient of <span className="text-white font-bold">{Math.abs(trend_slope).toFixed(6)}</span> per charge/discharge cycle. At the current charging rates and load profile, SOH is projected to hit the critical <span className="text-rose-400 font-bold">70% End of Life (EOL) limit</span> at cycle <span className="text-white font-bold">{eol_cycle}</span>.
              </p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-1">
              <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">BMS Operational Actions Required</span>
              <p className="leading-relaxed font-medium">
                To extend the remaining useful life (RUL) by an estimated <span className="text-emerald-400 font-bold">15-20%</span>, it is recommended to adjust the vehicle BMS parameter sets: restrict charge capacity limits to <span className="text-white font-bold">85% SoC</span> and enforce low-rate cell balancing intervals.
              </p>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

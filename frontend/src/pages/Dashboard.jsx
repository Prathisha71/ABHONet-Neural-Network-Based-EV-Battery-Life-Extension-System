import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Thermometer, Zap, AlertTriangle, ShieldCheck, RefreshCw, Battery } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import GaugeChart from '../components/GaugeChart';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://127.0.0.1:5000/api/dashboard-stats');
      setStats(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to connect to BMS API Server. Make sure python backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // Poll every 10 seconds for real-time updates
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-slate-400 font-medium">Connecting to EV Core BMS...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
        <AlertTriangle className="w-16 h-16 text-rose-500 animate-pulse" />
        <h2 className="text-2xl font-bold text-white">BMS Server Offline</h2>
        <p className="text-slate-400 max-w-md">{error}</p>
        <button
          onClick={fetchStats}
          className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold rounded-xl hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const { latest_telemetry, health_metrics, thermal_analysis, recent_activity } = stats;

  // Format historical data for Recharts
  const chartData = [...recent_activity].reverse().map((log) => ({
    time: new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    soc: Math.round(log.soc * 100),
    temp: Math.round(log.temperature),
    voltage: parseFloat(log.voltage.toFixed(2))
  }));

  const getRiskBadgeColor = (level) => {
    if (level === 'Critical') return 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.1)]';
    if (level === 'Warning') return 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)]';
    return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Telemetry Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">Real-time artificial intelligence EV core battery performance index.</p>
        </div>
        <button
          onClick={fetchStats}
          className="p-3 bg-slate-900 border border-white/5 rounded-xl hover:border-cyan-500/30 transition-all text-slate-400 hover:text-white"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Main Gauges & Health Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="flex flex-col items-center justify-center text-center">
          <GaugeChart value={health_metrics.soc * 100} title="State of Charge" unit="%" />
          <div className="mt-4 flex items-center space-x-2 text-slate-400 text-xs">
            <Zap className="w-4 h-4 text-amber-500" />
            <span>Voltage: {latest_telemetry.voltage.toFixed(2)} V</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col items-center justify-center text-center">
          <GaugeChart value={health_metrics.soh * 100} title="State of Health" unit="%" />
          <div className="mt-4 flex items-center space-x-2 text-slate-400 text-xs">
            <Battery className="w-4 h-4 text-cyan-400" />
            <span>SOH Loss: {health_metrics.soh_loss_pct}%</span>
          </div>
        </GlassCard>

        {/* Battery Health Analytics Core */}
        <GlassCard className="flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">BMS Diagnostic Status</span>
            <div className="flex justify-between items-center mt-3">
              <span className="text-slate-300 font-medium">BMS Risk Level:</span>
              <span className={`px-3 py-1 rounded-full border text-xs font-bold ${getRiskBadgeColor(health_metrics.risk_level)}`}>
                {health_metrics.risk_level}
              </span>
            </div>
            <div className="flex justify-between items-center mt-4">
              <span className="text-slate-300 font-medium">Remaining Life (RUL):</span>
              <span className="text-white font-extrabold text-lg">{health_metrics.rul_cycles} Cycles</span>
            </div>
            <div className="flex justify-between items-center mt-4">
              <span className="text-slate-300 font-medium">Thermal Profile:</span>
              <span className={`text-sm font-semibold ${thermal_analysis.thermal_status === 'Nominal' ? 'text-emerald-400' : 'text-amber-400'}`}>
                {thermal_analysis.thermal_status}
              </span>
            </div>
          </div>

          <div className="border-t border-white/5 pt-4 mt-6 flex items-center space-x-3 text-xs text-slate-400">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <span>AI models validated: MAE &lt; 2.0%</span>
          </div>
        </GlassCard>
      </div>

      {/* Grid of Micro-metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard className="flex items-center space-x-4 py-4 px-5">
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/10">
            <Thermometer className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Pack Temp</p>
            <p className="text-xl font-bold text-white">{latest_telemetry.temperature.toFixed(1)}°C</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center space-x-4 py-4 px-5">
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/10">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Current Load</p>
            <p className="text-xl font-bold text-white">{latest_telemetry.current.toFixed(2)} A</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center space-x-4 py-4 px-5">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
            <RefreshCw className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Cycles</p>
            <p className="text-xl font-bold text-white">{latest_telemetry.cycle} cycles</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center space-x-4 py-4 px-5">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Severity Score</p>
            <p className="text-xl font-bold text-white">{health_metrics.severity_score} / 100</p>
          </div>
        </GlassCard>
      </div>

      {/* Real-time Telemetry Trend Graph */}
      <GlassCard className="p-6">
        <h2 className="text-lg font-bold text-white mb-6">Real-time Battery Charge & Thermal Profile</h2>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorSoc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="time" stroke="#475569" fontSize={11} tickLine={false} />
              <YAxis stroke="#475569" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Area type="monotone" dataKey="soc" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorSoc)" name="SoC (%)" />
              <Area type="monotone" dataKey="temp" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#colorTemp)" name="Temp (°C)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </div>
  );
}

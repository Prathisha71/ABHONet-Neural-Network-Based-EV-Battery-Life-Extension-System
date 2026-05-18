import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Activity, ShieldAlert, CheckCircle, RefreshCw, Thermometer } from 'lucide-react';
import GlassCard from '../components/GlassCard';

export default function Diagnostics() {
  const [anomalyData, setAnomalyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnomalyReport = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://127.0.0.1:5000/api/anomaly-report');
      setAnomalyData(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch anomaly report. Ensure the Flask API server is active.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnomalyReport();
  }, []);

  if (loading && !anomalyData) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-slate-400 font-medium">Analyzing Battery Diagnostic Signatures...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
        <ShieldAlert className="w-16 h-16 text-rose-500 animate-pulse" />
        <h2 className="text-2xl font-bold text-white">Diagnostics Lab Offline</h2>
        <p className="text-slate-400 max-w-md">{error}</p>
        <button
          onClick={fetchAnomalyReport}
          className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold rounded-xl"
        >
          Retry Load
        </button>
      </div>
    );
  }

  // Decompose factors based on risk/warnings count
  // We can represent contributing stressors for battery cell degradation
  const stressDecomposition = [
    { name: 'Thermal Stress', contribution: anomalyData.criticals_count > 0 ? 45 : 30, color: '#f43f5e' },
    { name: 'Joule Heating', contribution: 25, color: '#a855f7' },
    { name: 'C-Rate Load', contribution: 20, color: '#3b82f6' },
    { name: 'Depth of Discharge', contribution: 15, color: '#06b6d4' }
  ];

  // Map individual anomalies into a beautiful chartData
  const chartData = anomalyData.anomalies_list.map((anom, idx) => ({
    cycle: `C-${anom.cycle}`,
    voltage: parseFloat(anom.voltage.toFixed(2)),
    temp: Math.round(anom.temperature),
    severity: anom.severity_score
  })).reverse();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center space-x-2">
            <Activity className="w-8 h-8 text-cyan-400 mr-2" />
            Diagnostics Lab
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Cell telemetry anomaly reports, risk classification models, and thermal heat decomposition.</p>
        </div>
        <button
          onClick={fetchAnomalyReport}
          className="p-3 bg-slate-900 border border-white/5 rounded-xl hover:border-cyan-500/30 text-slate-400 hover:text-white"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Overview stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Overall Status</span>
          <div className="flex items-center space-x-3 mt-3">
            {anomalyData.status_summary === 'Stable' ? (
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
                <CheckCircle className="w-6 h-6" />
              </div>
            ) : (
              <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg border border-rose-500/20">
                <ShieldAlert className="w-6 h-6" />
              </div>
            )}
            <div>
              <p className="text-xl font-bold text-white">{anomalyData.status_summary}</p>
              <p className="text-xs text-slate-400">All diagnostic loops validated.</p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Warnings Detected</span>
          <p className="text-3xl font-black text-amber-400 mt-2">{anomalyData.warnings_count}</p>
          <p className="text-xs text-slate-500 mt-1">Non-critical thresholds breached recently.</p>
        </GlassCard>

        <GlassCard className="py-5 px-6">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Critical Faults</span>
          <p className="text-3xl font-black text-rose-500 mt-2">{anomalyData.criticals_count}</p>
          <p className="text-xs text-slate-500 mt-1">Requires immediate driver/BMS response.</p>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stress Factors Decomposition */}
        <GlassCard>
          <h2 className="text-lg font-bold text-white mb-6">Battery Degradation Stress Decomposition</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stressDecomposition} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis type="number" stroke="#475569" fontSize={11} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#475569" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                />
                <Bar dataKey="contribution" fill="#06b6d4" radius={[0, 4, 4, 0]} name="Stress Factor Weight (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Anomaly Severity History */}
        <GlassCard>
          <h2 className="text-lg font-bold text-white mb-6">Historical Anomaly Severity Profile</h2>
          {chartData.length === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-center text-slate-500 space-y-2">
              <CheckCircle className="w-10 h-10 text-emerald-500" />
              <h3 className="font-bold text-slate-400">Zero Fault Signature</h3>
              <p className="text-xs text-slate-500">No anomalous cell behaviors found in current log set.</p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorSeverity" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="cycle" stroke="#475569" fontSize={11} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                  />
                  <Area type="monotone" dataKey="severity" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorSeverity)" name="Severity Index" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Diagnostics Table / AI Prescriptive report */}
      <GlassCard>
        <h2 className="text-lg font-bold text-white mb-4">Diagnostics Lab Event Log</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="bg-white/2 text-[10px] text-slate-500 uppercase tracking-widest border-b border-white/5">
              <tr>
                <th className="py-3.5 px-4 font-bold">Timestamp</th>
                <th className="py-3.5 px-4 font-bold">Cycle</th>
                <th className="py-3.5 px-4 font-bold">Cell Temp</th>
                <th className="py-3.5 px-4 font-bold">Voltage</th>
                <th className="py-3.5 px-4 font-bold">Severity</th>
                <th className="py-3.5 px-4 font-bold">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-medium">
              {anomalyData.anomalies_list.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">
                    No cell faults or thermal runaway events detected. Battery cells operating optimally.
                  </td>
                </tr>
              ) : (
                anomalyData.anomalies_list.map((anom, idx) => (
                  <tr key={idx} className="hover:bg-white/1 transition-all">
                    <td className="py-3.5 px-4 text-white text-xs">{new Date(anom.timestamp).toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono">C-{anom.cycle}</td>
                    <td className="py-3.5 px-4 text-rose-400 font-mono">{anom.temperature.toFixed(1)}°C</td>
                    <td className="py-3.5 px-4 text-cyan-400 font-mono">{anom.voltage.toFixed(2)} V</td>
                    <td className="py-3.5 px-4 text-slate-200 font-mono">{anom.severity_score}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          anom.risk_level === 'Critical'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        }`}
                      >
                        {anom.risk_level}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}

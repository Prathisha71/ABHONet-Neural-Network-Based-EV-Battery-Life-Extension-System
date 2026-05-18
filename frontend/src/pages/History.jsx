import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { History, ShieldAlert, CheckCircle, RefreshCw, FileSpreadsheet, Search, SlidersHorizontal } from 'lucide-react';
import GlassCard from '../components/GlassCard';

export default function HistoryLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filtering & Search state
  const [searchRisk, setSearchRisk] = useState('All');
  const [searchCycle, setSearchCycle] = useState('');

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://127.0.0.1:5000/api/history?limit=150');
      setLogs(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch historical database logs. Ensure the python backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleExportCSV = () => {
    // Basic CSV generator helper
    const headers = ['Timestamp', 'Cycle', 'Voltage (V)', 'Current (A)', 'Temperature (°C)', 'SoC (%)', 'SoH (%)', 'Risk Level', 'Severity Score'];
    const rows = logs.map(log => [
      log.timestamp,
      log.cycle,
      log.voltage.toFixed(2),
      log.current.toFixed(2),
      log.temperature.toFixed(1),
      (log.soc * 100).toFixed(1),
      (log.soh * 100).toFixed(1),
      log.risk_level,
      log.severity_score
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BMS_Telemetry_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading && logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-slate-400 font-medium">Fetching Battery History Vault...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
        <ShieldAlert className="w-16 h-16 text-rose-500 animate-pulse" />
        <h2 className="text-2xl font-bold text-white">Database Logs Offline</h2>
        <p className="text-slate-400 max-w-md">{error}</p>
        <button
          onClick={fetchHistory}
          className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold rounded-xl"
        >
          Retry Load
        </button>
      </div>
    );
  }

  // Apply filters
  const filteredLogs = logs.filter(log => {
    const matchesRisk = searchRisk === 'All' || log.risk_level === searchRisk;
    const matchesCycle = searchCycle === '' || log.cycle.toString() === searchCycle;
    return matchesRisk && matchesCycle;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center space-x-2">
            <History className="w-8 h-8 text-cyan-400 mr-2" />
            Historical Logs
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">SQLite database repository of all core battery diagnostic telemetry and health classifications.</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-2 px-4 py-2.5 bg-slate-900 border border-white/5 hover:border-emerald-500/30 text-emerald-400 rounded-xl transition-all"
          >
            <FileSpreadsheet className="w-5 h-5" />
            <span className="text-sm font-semibold">Export CSV</span>
          </button>
          <button
            onClick={fetchHistory}
            className="p-3 bg-slate-900 border border-white/5 rounded-xl hover:border-cyan-500/30 text-slate-400 hover:text-white"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Filter and Search Panel */}
      <GlassCard className="py-4 px-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-4 flex-wrap gap-y-2">
          {/* Risk Level Filter */}
          <div className="flex items-center space-x-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <label className="text-xs text-slate-400 font-bold uppercase">Risk Level</label>
            <select
              value={searchRisk}
              onChange={(e) => setSearchRisk(e.target.value)}
              className="bg-slate-950 border border-white/5 text-slate-300 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              <option value="All">All Levels</option>
              <option value="Stable">Stable</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          {/* Cycle filter */}
          <div className="flex items-center space-x-2">
            <Search className="w-4 h-4 text-slate-500" />
            <label className="text-xs text-slate-400 font-bold uppercase">Filter Cycle</label>
            <input
              type="number"
              placeholder="e.g. 5"
              value={searchCycle}
              onChange={(e) => setSearchCycle(e.target.value)}
              className="bg-slate-950 border border-white/5 text-slate-300 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-500 w-24 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        </div>

        <span className="text-xs text-slate-500 font-bold uppercase">
          Showing {filteredLogs.length} / {logs.length} database logs
        </span>
      </GlassCard>

      {/* Database Grid */}
      <GlassCard className="p-6">
        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="bg-white/2 text-[10px] text-slate-500 uppercase tracking-widest border-b border-white/5 sticky top-0 bg-slate-900 z-10">
              <tr>
                <th className="py-3.5 px-4 font-bold">Timestamp</th>
                <th className="py-3.5 px-4 font-bold">Cycle</th>
                <th className="py-3.5 px-4 font-bold">Voltage (V)</th>
                <th className="py-3.5 px-4 font-bold">Current (A)</th>
                <th className="py-3.5 px-4 font-bold">Temp (°C)</th>
                <th className="py-3.5 px-4 font-bold">SoC (%)</th>
                <th className="py-3.5 px-4 font-bold">SoH (%)</th>
                <th className="py-3.5 px-4 font-bold">Risk Level</th>
                <th className="py-3.5 px-4 font-bold">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-medium">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-slate-500 font-medium">
                    No battery logs match the active filter criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/1 transition-all">
                    <td className="py-3.5 px-4 text-white text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono">C-{log.cycle}</td>
                    <td className="py-3.5 px-4 text-cyan-400 font-mono">{log.voltage.toFixed(2)} V</td>
                    <td className="py-3.5 px-4 text-purple-400 font-mono">{log.current.toFixed(2)} A</td>
                    <td className="py-3.5 px-4 text-rose-400 font-mono">{log.temperature.toFixed(1)}°C</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-mono">{(log.soc * 100).toFixed(1)}%</td>
                    <td className="py-3.5 px-4 text-cyan-400 font-mono">{(log.soh * 100).toFixed(1)}%</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border ${
                          log.risk_level === 'Critical'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                            : log.risk_level === 'Warning'
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        }`}
                      >
                        {log.risk_level}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono">{log.severity_score}</td>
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

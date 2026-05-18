import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import BatteryAnalysis from './pages/BatteryAnalysis';
import Diagnostics from './pages/Diagnostics';
import Forecast from './pages/Forecast';
import HistoryLogs from './pages/History';

export default function App() {
  return (
    <Router>
      <div className="flex bg-[#09090e] min-h-screen text-slate-100 font-sans antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        
        {/* Sleek Sidebar Navigation */}
        <Sidebar />

        {/* Dynamic Main Stage */}
        <main className="flex-1 p-8 lg:p-12 overflow-y-auto max-h-screen">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/battery-analysis" element={<BatteryAnalysis />} />
            <Route path="/diagnostics" element={<Diagnostics />} />
            <Route path="/forecast" element={<Forecast />} />
            <Route path="/history" element={<HistoryLogs />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

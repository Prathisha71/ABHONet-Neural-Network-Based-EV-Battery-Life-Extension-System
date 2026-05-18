import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Brain, Activity, TrendingUp, History, ShieldAlert } from 'lucide-react';

export default function Sidebar() {
  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'AI Prediction', path: '/battery-analysis', icon: Brain },
    { name: 'Diagnostics Lab', path: '/diagnostics', icon: Activity },
    { name: 'Trend Forecast', path: '/forecast', icon: TrendingUp },
    { name: 'History Logs', path: '/history', icon: History },
  ];

  return (
    <aside className="w-64 bg-slate-950/80 border-r border-white/5 flex flex-col justify-between py-6 px-4 h-screen sticky top-0 backdrop-blur-lg">
      <div>
        {/* Brand/Logo */}
        <div className="flex items-center space-x-3 px-2 mb-10">
          <div className="p-2 bg-gradient-to-tr from-cyan-500 to-purple-600 rounded-lg shadow-lg shadow-cyan-500/20">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider text-white">ABHONet</h1>
            <span className="text-xs text-cyan-400 font-semibold tracking-widest uppercase">EV Core BMS</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center space-x-3.5 px-4 py-3 rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/10 to-purple-600/10 border border-cyan-500/20 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.05)]'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium text-sm">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer info */}
      <div className="px-4 py-3 bg-white/2 rounded-xl border border-white/5 text-center">
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">System Status</p>
        <div className="flex items-center justify-center space-x-2 mt-1">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-xs text-emerald-400 font-medium">BMS Active</span>
        </div>
      </div>
    </aside>
  );
}

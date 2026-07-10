import React from 'react';
import dynamic from 'next/dynamic';
import TimeSlider from '../../components/TimeSlider';
import AlertBroadcastPanel from '../../components/AlertBroadcastPanel';
import { DashboardProvider, useDashboard } from '../../context/DashboardContext';

const HexMap = dynamic(() => import('../../components/HexMap'), { ssr: false });

function DashboardSidebar() {
  const { activeLayer, setActiveLayer } = useDashboard();
  
  return (
    <aside className="w-80 bg-slate-900 border-r border-slate-800 p-6 flex flex-col justify-between">
      <div>
        <h2 className="text-xl font-bold text-white mb-2">BaroNet GIS Console</h2>
        <p className="text-xs text-slate-400 mb-6">Real-Time Atmospheric Map</p>
        
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-2">Grid Operations</h3>
          <div className="flex gap-2">
            <button 
              onClick={() => setActiveLayer('pressure')}
              className={`flex-1 px-3 py-2 rounded text-xs transition ${activeLayer === 'pressure' ? 'bg-slate-700 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-400'}`}
            >
              Pressure
            </button>
            <button 
              onClick={() => setActiveLayer('floodrisk')}
              className={`flex-1 px-3 py-2 rounded text-xs transition ${activeLayer === 'floodrisk' ? 'bg-slate-700 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-400'}`}
            >
              Flood Risk
            </button>
          </div>
        </div>
        
        <AlertBroadcastPanel />
      </div>
      <div>
        <p className="text-[10px] text-slate-500">BaroNet v1.0 · Emergency Operations Mode</p>
      </div>
    </aside>
  );
}

export default function DashboardHome() {
        
  return (
    <DashboardProvider>
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar controls */}
        <DashboardSidebar />
        
        {/* Main Map viewport */}
        <main className="flex-1 relative flex flex-col">
          <div className="flex-1">
            <HexMap />
          </div>
          <div className="absolute bottom-6 left-6 right-6">
            <TimeSlider />
          </div>
        </main>
      </div>
    </DashboardProvider>
  );
}

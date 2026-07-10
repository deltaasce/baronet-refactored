'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useDashboard } from '../context/DashboardContext';

export default function TimeSlider() {
  const { currentTimestamp, setCurrentTimestamp, isReplaying, setIsReplaying, replayRange, setReplayRange } = useDashboard();
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1x, 2x, 5x
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() - 24);
    return d.toISOString().slice(0, 16);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 16));
  const animationRef = useRef<number>();

  useEffect(() => {
    // If user changes dates, update the replay range
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    if (start < end) {
      setReplayRange([start, end]);
      if (!currentTimestamp || currentTimestamp < start || currentTimestamp > end) {
        setCurrentTimestamp(start);
      }
    }
  }, [startDate, endDate, setReplayRange, setCurrentTimestamp]);

  useEffect(() => {
    if (isReplaying && replayRange) {
      const interval = setInterval(() => {
        setCurrentTimestamp((prev) => {
          if (!prev) return replayRange[0];
          // Increment 5 mins per tick, multiplied by speed
          const next = prev + 5 * 60 * 1000 * playbackSpeed; 
          if (next >= replayRange[1]) {
            setIsReplaying(false);
            return replayRange[1];
          }
          return next;
        });
      }, 500); // tick every 500ms

      return () => clearInterval(interval);
    }
  }, [isReplaying, replayRange, setCurrentTimestamp, setIsReplaying, playbackSpeed]);

  const toggleReplay = () => {
    if (!isReplaying && currentTimestamp && replayRange && currentTimestamp >= replayRange?.[1]) {
      // Reset to start if finished
      setCurrentTimestamp(replayRange[0]);
    }
    setIsReplaying(!isReplaying);
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsReplaying(false);
    setCurrentTimestamp(Number(e.target.value));
  };

  if (!replayRange || !currentTimestamp) return null;

  const progress = ((currentTimestamp - replayRange[0]) / (replayRange[1] - replayRange[0])) * 100;

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-4 flex flex-col gap-3 shadow-xl w-full max-w-2xl mx-auto">
      <div className="flex justify-between items-center text-xs text-slate-300 gap-4">
        <div className="flex items-center gap-2">
          <span>Start:</span>
          <input 
            type="datetime-local" 
            className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <span>End:</span>
          <input 
            type="datetime-local" 
            className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <span>Speed:</span>
          <select 
            className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
            value={playbackSpeed}
            onChange={e => setPlaybackSpeed(Number(e.target.value))}
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={5}>5x</option>
            <option value={10}>10x</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button 
          onClick={toggleReplay}
          className={`px-4 py-2 rounded text-xs font-bold transition-colors ${isReplaying ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
        >
          {isReplaying ? 'PAUSE' : 'PLAY'}
        </button>
        <div className="flex-1 relative flex items-center h-6">
          <input 
            type="range" 
            min={replayRange[0]} 
            max={replayRange[1]} 
            value={currentTimestamp} 
            onChange={handleSliderChange}
            className="w-full h-2 bg-slate-800 rounded appearance-none cursor-pointer relative z-10 opacity-0"
          />
          <div className="absolute left-0 right-0 h-2 bg-slate-800 rounded overflow-hidden pointer-events-none">
            <div className="h-full bg-blue-500" style={{ width: `${progress}%` }} />
          </div>
          <div 
            className="absolute h-4 w-4 bg-white rounded-full shadow pointer-events-none transform -translate-x-1/2" 
            style={{ left: `${progress}%` }} 
          />
        </div>
      </div>
      <div className="flex justify-between px-2 text-xs text-slate-400 font-mono">
        <span>{new Date(replayRange[0]).toLocaleString()}</span>
        <span className="text-blue-400 font-bold">{new Date(currentTimestamp).toLocaleString()}</span>
        <span>{new Date(replayRange[1]).toLocaleString()}</span>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useRef } from 'react';
import { useDashboard } from '../context/DashboardContext';

export default function TimeSlider() {
  const { currentTimestamp, setCurrentTimestamp, isReplaying, setIsReplaying, replayRange, setReplayRange } = useDashboard();
  const animationRef = useRef<number>();

  useEffect(() => {
    // Mocking a replay range for the last 24 hours if not set
    if (!replayRange) {
      const now = Date.now();
      const oneDayAgo = now - 24 * 60 * 60 * 1000;
      setReplayRange([oneDayAgo, now]);
      setCurrentTimestamp(oneDayAgo);
    }
  }, [replayRange, setReplayRange, setCurrentTimestamp]);

  useEffect(() => {
    if (isReplaying && replayRange) {
      const play = () => {
        setCurrentTimestamp((prev) => {
          if (!prev) return replayRange[0];
          const next = prev + 5 * 60 * 1000; // Increment by 5 mins per frame for speed
          if (next >= replayRange[1]) {
            setIsReplaying(false);
            return replayRange[1];
          }
          return next;
        });
        animationRef.current = requestAnimationFrame(play);
      };
      
      // We throttle it a bit using setTimeout within rAF, but for simplicity let's just use an interval
      const interval = setInterval(() => {
        setCurrentTimestamp((prev) => {
          if (!prev) return replayRange[0];
          const next = prev + 15 * 60 * 1000; // Increment 15 mins
          if (next >= replayRange[1]) {
            setIsReplaying(false);
            return replayRange[1];
          }
          return next;
        });
      }, 500); // update every 500ms

      return () => clearInterval(interval);
    }
  }, [isReplaying, replayRange, setCurrentTimestamp, setIsReplaying]);

  const toggleReplay = () => {
    if (!isReplaying && currentTimestamp === replayRange?.[1]) {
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
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-4 flex flex-col gap-2 shadow-xl w-full max-w-2xl mx-auto">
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

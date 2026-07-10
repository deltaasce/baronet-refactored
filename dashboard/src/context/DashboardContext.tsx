'use client';

import React, { createContext, useContext, useState } from 'react';

interface DashboardContextType {
  currentTimestamp: number | null;
  setCurrentTimestamp: React.Dispatch<React.SetStateAction<number | null>>;
  isReplaying: boolean;
  setIsReplaying: (playing: boolean) => void;
  replayRange: [number, number] | null;
  setReplayRange: (range: [number, number] | null) => void;
  targetPolygon: any | null;
  setTargetPolygon: (polygon: any | null) => void;
  targetH3Indices: string[];
  setTargetH3Indices: (indices: string[]) => void;
  activeLayer: 'pressure' | 'heatmap' | 'floodrisk';
  setActiveLayer: (layer: 'pressure' | 'heatmap' | 'floodrisk') => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [currentTimestamp, setCurrentTimestamp] = useState<number | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayRange, setReplayRange] = useState<[number, number] | null>(null);
  const [targetPolygon, setTargetPolygon] = useState<any | null>(null);
  const [targetH3Indices, setTargetH3Indices] = useState<string[]>([]);
  const [activeLayer, setActiveLayer] = useState<'pressure' | 'heatmap' | 'floodrisk'>('pressure');

  return (
    <DashboardContext.Provider
      value={{
        currentTimestamp,
        setCurrentTimestamp,
        isReplaying,
        setIsReplaying,
        replayRange,
        setReplayRange,
        targetPolygon,
        setTargetPolygon,
        targetH3Indices,
        setTargetH3Indices,
        activeLayer,
        setActiveLayer,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
}

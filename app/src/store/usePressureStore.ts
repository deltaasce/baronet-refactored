import { create } from 'zustand';
import { PressureReading, PressureDelta, DeltaClassification } from '../types/pressure';

interface PressureState {
  currentPressure: number | null;
  pressureHistory: PressureReading[];
  currentDelta: PressureDelta | null;
  deltaClassification: DeltaClassification;
  isBarometerAvailable: boolean;
  isMonitoring: boolean;
  readingsCount: number;
  aggregations?: any[];

  setAvailability: (available: boolean) => void;
  setMonitoring: (monitoring: boolean) => void;
  addBatch: (readings: PressureReading[]) => void;
  updateDelta: (delta: PressureDelta) => void;
  reset: () => void;
  setAggregations: (aggs: any[]) => void;
}

export const usePressureStore = create<PressureState>((set) => ({
  currentPressure: null,
  pressureHistory: [],
  currentDelta: null,
  deltaClassification: 'STABLE',
  isBarometerAvailable: false,
  isMonitoring: false,
  readingsCount: 0,
  aggregations: [],

  setAvailability: (available) => set({ isBarometerAvailable: available }),
  
  setMonitoring: (monitoring) => set({ isMonitoring: monitoring }),

  addBatch: (readings) => set((state) => {
    if (readings.length === 0) return state;
    
    const newHistory = [...state.pressureHistory, ...readings];
    // Keep only last 60 minutes
    const sixtyMinsAgo = Date.now() - 60 * 60 * 1000;
    const filteredHistory = newHistory.filter(r => r.timestamp >= sixtyMinsAgo);

    return {
      currentPressure: readings[readings.length - 1].pressure,
      pressureHistory: filteredHistory,
      readingsCount: state.readingsCount + readings.length
    };
  }),

  updateDelta: (delta) => set({ 
    currentDelta: delta,
    deltaClassification: delta.classification || 'STABLE'
  }),

  reset: () => set({
    currentPressure: null,
    pressureHistory: [],
    currentDelta: null,
    deltaClassification: 'STABLE',
    isMonitoring: false,
    readingsCount: 0
  }),

  setAggregations: (aggs) => set({ aggregations: aggs })
}));

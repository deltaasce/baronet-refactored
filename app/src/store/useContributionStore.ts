import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ContributionState {
  totalReadings: number;
  todayReadings: number;
  batteryUsedPercent: number;
  contributorSince: number | null;
  lastReadingDate: string | null;
  localLiveTicks: number;
  liteMode: boolean;
  monitoring: boolean;

  incrementReadings: (count: number) => void;
  incrementLocalLiveTicks: () => void;
  updateBatteryUsage: (percent: number) => void;
  resetToday: () => void;
  setLiteMode: (value: boolean) => void;
  setMonitoring: (value: boolean) => void;
}

export const useContributionStore = create<ContributionState>()(
  persist(
    (set) => ({
      totalReadings: 0,
      todayReadings: 0,
      batteryUsedPercent: 0,
      contributorSince: null,
      lastReadingDate: null,
      localLiveTicks: 0,
      liteMode: false,
      monitoring: true,

      incrementReadings: (count) => set((state) => {
        const todayStr = new Date().toISOString().split('T')[0];
        const isNewDay = state.lastReadingDate !== todayStr;

        return {
          totalReadings: state.totalReadings + count,
          todayReadings: isNewDay ? count : state.todayReadings + count,
          lastReadingDate: todayStr,
          contributorSince: state.contributorSince || Date.now(),
        };
      }),

      incrementLocalLiveTicks: () => set((state) => ({ localLiveTicks: state.localLiveTicks + 1 })),

      updateBatteryUsage: (percent) => set({ batteryUsedPercent: percent }),

      resetToday: () => set({ todayReadings: 0 }),

      setLiteMode: (value) => set({ liteMode: value }),
      setMonitoring: (value) => set({ monitoring: value }),
    }),
    {
      name: 'contribution-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

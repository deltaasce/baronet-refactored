import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type UserMode = 'CONTRIBUTOR' | 'RECEIVER' | null;

interface UserState {
  deviceId: string;
  isLiteMode: boolean;
  mode: UserMode;
  hasCompletedOnboarding: boolean;
  setLiteMode: (lite: boolean) => void;
  setMode: (mode: UserMode) => void;
  setOnboardingComplete: (complete: boolean) => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      deviceId: 'rotating-anon-device-id',
      isLiteMode: false,
      mode: null,
      hasCompletedOnboarding: false,
      setLiteMode: (lite) => set({ isLiteMode: lite }),
      setMode: (mode) => set({ mode }),
      setOnboardingComplete: (complete) => set({ hasCompletedOnboarding: complete }),
    }),
    {
      name: 'user-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

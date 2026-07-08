import { create } from 'zustand';

interface UserState {
  deviceId: string;
  isLiteMode: boolean;
  setLiteMode: (lite: boolean) => void;
}

export const useUserStore = create<UserState>((set) => ({
  deviceId: 'rotating-anon-device-id',
  isLiteMode: false,
  setLiteMode: (lite) => set({ isLiteMode: lite }),
}));

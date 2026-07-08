import { create } from 'zustand';
import { AlertPayload } from '../types/alert';

interface AlertState {
  activeAlerts: AlertPayload[];
  activeRedAlert: AlertPayload | null;
  addAlert: (alert: AlertPayload) => void;
  clearAlerts: () => void;
  setActiveRedAlert: (alert: AlertPayload | null) => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  activeAlerts: [],
  activeRedAlert: null,
  addAlert: (alert) => set((state) => ({ activeAlerts: [...state.activeAlerts, alert] })),
  clearAlerts: () => set({ activeAlerts: [] }),
  setActiveRedAlert: (alert) => set({ activeRedAlert: alert }),
}));

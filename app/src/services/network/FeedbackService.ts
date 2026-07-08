import { apiClient } from './ApiClient';
import { useUserStore } from '../../store/useUserStore';

export interface FeedbackPayload {
  category: 'BUG' | 'FALSE_POSITIVE' | 'UI_CONFUSION' | 'BATTERY_DRAIN';
  message: string;
  h3Index: string;
}

export const submitFeedback = async (payload: FeedbackPayload) => {
  const deviceId = useUserStore.getState().deviceId;
  return apiClient.post('/feedback', {
    ...payload,
    deviceId,
    appVersion: '1.0.0-beta', // Injected via expo-constants in production
  });
};

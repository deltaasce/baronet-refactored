import { useAlertStore } from '../../store/useAlertStore';
import { HapticService } from './HapticService';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { AlertPayload } from '../../types/alert';

export class AlertManager {
  static async processIncomingAlert(payload: AlertPayload) {
    // 1. Persist to Zustand store
    useAlertStore.getState().addAlert(payload);

    // 2. Execute Tier-Specific Actions
    switch (payload.tier) {
      case 'YELLOW':
        this.handleTier1(payload);
        break;
      case 'ORANGE':
        this.handleTier2(payload);
        break;
      case 'RED':
        this.handleTier3(payload);
        break;
    }
  }

  private static handleTier1(payload: AlertPayload) {
    // UI updates automatically via Zustand subscription in HomeScreen/MapScreen
    // No push notification, no haptics.
  }

  private static async handleTier2(payload: AlertPayload) {
    // Trigger standard local push notification with sound
    await notifee.displayNotification({
      title: 'BaroNet Weather Alert',
      body: payload.message,
      android: {
        channelId: 'baronet_alerts',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        color: '#F97316' // Orange
      }
    });
  }

  private static async handleTier3(payload: AlertPayload) {
    // 1. Trigger Signature Haptic
    await HapticService.pressurePulse();
    
    // 2. Trigger Full-Screen Overlay (handled by App.tsx listening to useAlertStore.activeRedAlert)
    useAlertStore.getState().setActiveRedAlert(payload);

    // 3. High-priority notification to break through DND if permitted
    await notifee.displayNotification({
      title: '⚠️ IMMEDIATE FLOOD RISK',
      body: payload.message,
      android: {
        channelId: 'severe-weather',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 500, 200, 500],
        color: '#EF4444', // Red
        fullScreenAction: { id: 'default' } // Wakes screen
      }
    });
  }
}

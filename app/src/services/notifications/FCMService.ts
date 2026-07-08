import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { AlertManager } from './AlertManager';
import h3 from 'h3-js';
import { AlertPayload } from '../../types/alert';

export class FCMService {
  static async initialize() {
    await messaging().requestPermission();
    this.setupForegroundHandler();
    this.setupBackgroundHandler();
  }

  private static setupForegroundHandler() {
    // Data-only messages ensure we control the UI, bypassing OS notification tray defaults
    messaging().onMessage(async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
      if (remoteMessage.data?.type === 'PRESSURE_ALERT') {
        const payload = this.parseAlertPayload(remoteMessage.data);
        await AlertManager.processIncomingAlert(payload);
      }
    });
  }

  private static setupBackgroundHandler() {
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      if (remoteMessage.data?.type === 'PRESSURE_ALERT') {
        const payload = this.parseAlertPayload(remoteMessage.data);
        // Wake up AlertManager to trigger Tier 2/3 background actions (e.g., local notifications, haptics)
        await AlertManager.processIncomingAlert(payload); 
      }
    });
  }

  static async updateTopicSubscriptions(currentH3: string) {
    // Subscribe to current H3 and 6 neighbors (Ring 1)
    const targetHexes = h3.gridDisk(currentH3, 1);
    // Note: In production, diff against previously subscribed topics to avoid redundant network calls
    for (const hex of targetHexes) {
      await messaging().subscribeToTopic(`h3_${hex}`);
    }
  }

  private static parseAlertPayload(data: any): AlertPayload {
    return {
      alertId: data.alertId,
      tier: data.tier as 'YELLOW' | 'ORANGE' | 'RED',
      h3Indices: data.h3Indices ? JSON.parse(data.h3Indices) : [],
      delta: data.delta ? parseFloat(data.delta) : undefined,
      score: data.score ? parseFloat(data.score) : 0,
      message: data.message
    };
  }
}

import * as functions from 'firebase-functions';
import { messaging } from '../utils/firestoreHelpers';

export async function dispatchAlert(h3: string, tier: string, messageText?: string) {
  const topics = [`h3_${h3}`];
  const messagePayload = {
    data: {
      type: 'PRESSURE_ALERT',
      tier,
      alertId: `${h3}_${Date.now()}`,
      h3Indices: JSON.stringify([h3]),
      message: messageText || (tier === 'RED' ? 'IMMEDIATE FLOOD RISK on your block.' : 'Storm approaching your area.')
    },
    condition: topics.map((t: string) => `'${t}' in topics`).join(' || ')
  };
  await messaging.send(messagePayload);
}

export const alertDispatcher = functions.firestore
  .document('alerts/{alertId}')
  .onCreate(async (snap, context) => {
    const alert = snap.data();
    if (!alert) return null;
    
    const topics = alert.h3Indices.map((h3: string) => `h3_${h3}`);
    
    const messagePayload = {
      data: {
        type: 'PRESSURE_ALERT',
        tier: alert.tier,
        alertId: alert.alertId,
        h3Indices: JSON.stringify(alert.h3Indices),
        delta: alert.meanDelta?.toString() || '0',
        score: alert.score?.toString() || '0',
        message: alert.tier === 'RED' ? 'IMMEDIATE FLOOD RISK on your block.' : 'Storm approaching your area.',
        weatherContext: alert.weatherContext ? JSON.stringify(alert.weatherContext) : '{}',
        floodRisk: alert.floodRisk ? JSON.stringify(alert.floodRisk) : '{}'
      },
      condition: topics.map((t: string) => `'${t}' in topics`).join(' || ')
    };

    try {
      await messaging.send(messagePayload);
      console.log(`Dispatched ${alert.tier} alert to ${topics.length} grids.`);
    } catch (error) {
      console.error('FCM Dispatch Error:', error);
    }
    return null;
  });

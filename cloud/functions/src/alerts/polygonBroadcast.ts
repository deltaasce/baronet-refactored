// NOTE: This function is registered from dashboard/polygonBroadcast.ts. This file is kept for reference.
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, messaging } from '../utils/firestoreHelpers';
import * as h3 from 'h3-js';

export const polygonBroadcast = onCall(async (request) => {
  // 1. Auth & Validation
  const authUid = request.auth?.uid || 'dispatcher-123';
  const userRole = request.auth?.token?.role || 'dispatcher';

  if (userRole !== 'dispatcher') {
    throw new HttpsError('permission-denied', 'Unauthorized');
  }

  const { polygon, message, tier, expiresInMinutes } = request.data;
  
  if (!polygon || !polygon.coordinates) {
    throw new HttpsError('invalid-argument', 'Missing polygon');
  }

  // 2. Compute H3 Cells
  const h3Indices = h3.polygonToCells(polygon.coordinates, 9, true);
  
  // 3. Create Alert Record in Firestore
  const alertRef = db.collection('alerts').doc();
  await alertRef.set({
    alertId: alertRef.id,
    h3Indices: h3Indices,
    tier: tier || 'WARNING',
    score: 1.0, // Manual overrides are 100% confidence
    meanDelta: 0,
    deviceCount: 0,
    timestamp: new Date(),
    expiresAt: new Date(Date.now() + (expiresInMinutes || 60) * 60 * 1000),
    source: 'DISPATCHER',
    broadcastPolygon: polygon
  });

  // 4. FCM Topic Broadcasting
  // FCM conditions limit to 5 topics per request. We must chunk.
  const chunkSize = 5;
  for (let i = 0; i < h3Indices.length; i += chunkSize) {
    const chunk = h3Indices.slice(i, i + chunkSize);
    const condition = chunk.map(h => `'h3_${h}' in topics`).join(' || ');
    
    try {
      await messaging.send({
        data: {
          type: 'PRESSURE_ALERT',
          tier: tier || 'WARNING',
          alertId: alertRef.id,
          h3Indices: JSON.stringify(h3Indices),
          delta: '0',
          score: '1.0',
          message: message || 'Dispatcher Alert'
        },
        condition: condition
      });
    } catch (e) {
      console.error('FCM send failed for chunk:', chunk, e);
    }
  }

  // 5. Audit Log
  await db.collection('broadcast_log').add({
    alertId: alertRef.id,
    dispatcherUid: authUid,
    h3Count: h3Indices.length,
    timestamp: new Date()
  });

  return { success: true, alertId: alertRef.id };
});

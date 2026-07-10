import * as functions from 'firebase-functions';
import { db, messaging } from '../utils/firestoreHelpers';
import { polygonToCells } from 'h3-js';

export const polygonBroadcast = functions.https.onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }
  
  try {
    // In a real app, verify auth here
    const authUid = 'dispatcher-123'; 

    const body = req.body;
    const { polygon, message, tier, expiresInMinutes } = body;

    if (!polygon || !polygon.coordinates) {
      res.status(400).json({ error: 'Invalid polygon' });
      return;
    }

    // 2. Compute H3 Cells
    const h3Indices = polygonToCells(polygon.coordinates, 9, true);

    // 3. Create Alert Record in Firestore
    const alertRef = db.collection('alerts').doc();
    await alertRef.set({
      alertId: alertRef.id,
      h3Indices: h3Indices,
      tier: tier || 'WARNING',
      score: 1.0, // Manual overrides are 100% confidence
      meanDelta: 0,
      deviceCount: 0, // In real scenario, count active devices
      timestamp: new Date(),
      expiresAt: new Date(Date.now() + (expiresInMinutes || 60) * 60 * 1000),
      source: 'DISPATCHER',
      broadcastPolygon: polygon
    });

    // 4. FCM Topic Broadcasting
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
        console.error('FCM Send Error Chunk:', chunk, e);
      }
    }

    // 5. Audit Log
    await db.collection('broadcast_log').add({
      alertId: alertRef.id,
      dispatcherUid: authUid,
      h3Count: h3Indices.length,
      timestamp: new Date()
    });

    res.status(200).json({ success: true, alertId: alertRef.id });
  } catch (error) {
    console.error('Broadcast proxy error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

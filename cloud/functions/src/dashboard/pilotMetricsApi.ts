import * as functions from 'firebase-functions';
import { db } from '../utils/firestoreHelpers';

export const getPilotMetrics = functions.https.onRequest(async (req, res) => {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  // Aggregate pings per device over last 24h
  const snapshot = await db.collection('pressure_readings')
    .where('timestamp', '>=', twentyFourHoursAgo)
    .get();

  const deviceMap = new Map<string, number>();
  snapshot.forEach(doc => {
    const data = doc.data();
    deviceMap.set(data.deviceId, (deviceMap.get(data.deviceId) || 0) + 1);
  });

  // Expected: 1 batch per 5 mins = 288 batches/day
  const EXPECTED_PINGS = 288; 
  const metrics = Array.from(deviceMap.entries()).map(([deviceId, count]) => ({
    deviceId,
    actualPings: count,
    healthStatus: count > (EXPECTED_PINGS * 0.8) ? 'HEALTHY' : 
                  count > (EXPECTED_PINGS * 0.3) ? 'DEGRADED' : 'OFFLINE'
  }));

  res.json({ metrics });
});

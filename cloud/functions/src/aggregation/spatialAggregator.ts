import * as functions from 'firebase-functions';
import { db, admin } from '../utils/firestoreHelpers';
import { gridDisk } from 'h3-js';

export const spatialAggregator = functions.firestore
  .document('pressure_readings/{docId}')
  .onWrite(async (change, context) => {
    if (!change.after.exists) return null;
    const data = change.after.data();
    if (!data) return null;
    if (data.processed) return null; // Prevent re-processing

    const h3Index = data.h3Index;
    const ts = data.timestamp.toMillis();
    
    // Snap to 5-minute window
    const FIVE_MIN_MS = 5 * 60 * 1000;
    const windowStart = Math.floor(ts / FIVE_MIN_MS) * FIVE_MIN_MS;
    const windowEnd = windowStart + FIVE_MIN_MS;
    
    const aggDocId = `${h3Index}_${windowStart}`;
    const aggRef = db.collection('grid_aggregations').doc(aggDocId);

    await db.runTransaction(async (t) => {
      const doc = await t.get(aggRef);
      const newPressure = data.readings.reduce((sum: number, r: any) => sum + r.p, 0) / data.readings.length;
      
      if (!doc.exists) {
        // Fetch neighbor data for gradient awareness
        const neighbors = gridDisk(h3Index, 1).filter((h: string) => h !== h3Index);
        
        // Fetch recent aggregations for neighbors
        const neighborData = await Promise.all(
          neighbors.map(async (neighborId) => {
            const neighborDocId = `${neighborId}_${windowStart}`;
            const nDoc = await t.get(db.collection('grid_aggregations').doc(neighborDocId));
            return nDoc.exists ? nDoc.data() : null;
          })
        ).then(res => res.filter(n => n !== null));
        
        t.set(aggRef, {
          h3Index,
          windowStart: admin.firestore.Timestamp.fromMillis(windowStart),
          windowEnd: admin.firestore.Timestamp.fromMillis(windowEnd),
          deviceCount: 1,
          meanPressure: newPressure,
          meanDelta: data.delta.d,
          maxDelta: data.delta.d,
          stdDev: 0,
          M2: 0,
          deltaRate: data.delta.d / (data.delta.dur / 60000), // hPa per min
          neighborData: neighborData
        });
      } else {
        const existing = doc.data()!;
        const newCount = existing.deviceCount + 1;
        const oldMeanDelta = existing.meanDelta;
        const newMeanDelta = oldMeanDelta + (data.delta.d - oldMeanDelta) / newCount;
        const newM2 = (existing.M2 || 0) + (data.delta.d - oldMeanDelta) * (data.delta.d - newMeanDelta);
        const newStdDev = newCount > 1 ? Math.sqrt(newM2 / (newCount - 1)) : 0;
        
        t.update(aggRef, {
          deviceCount: newCount,
          meanPressure: ((existing.meanPressure * existing.deviceCount) + newPressure) / newCount,
          meanDelta: newMeanDelta,
          maxDelta: Math.max(existing.maxDelta, data.delta.d),
          M2: newM2,
          stdDev: newStdDev,
        });
      }
    });

    // Mark raw ping as processed
    await change.after.ref.update({ processed: true });
    return null;
  });

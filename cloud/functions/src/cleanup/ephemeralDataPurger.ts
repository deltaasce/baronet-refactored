import * as functions from 'firebase-functions';
import { db, admin } from '../utils/firestoreHelpers';

// Runs every 6 hours
export const ephemeralDataPurger = functions.pubsub.schedule('every 6 hours').onRun(async (context) => {
  const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
  const cutoffTimestamp = admin.firestore.Timestamp.fromDate(cutoff);

  const snapshot = await db.collection('pressure_readings')
    .where('timestamp', '<', cutoffTimestamp)
    .limit(500) // Batch limit to avoid timeout
    .get();

  if (snapshot.empty) return null;

  const batch = db.batch();
  snapshot.docs.forEach(doc => {
    batch.delete(doc.ref);
  });

  await batch.commit();
  console.log(`Purged ${snapshot.size} expired pressure readings.`);
  return null;
});

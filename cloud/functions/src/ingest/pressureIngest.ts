import * as functions from 'firebase-functions';
import { admin, db } from '../utils/firestoreHelpers';
import { IngestPayloadSchema } from './validators';

export const pressureIngest = functions.https.onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const parseResult = IngestPayloadSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: parseResult.error.format() });
    return;
  }

  const payload = parseResult.data;

  // Distributed Rate limiting using Firestore
  const rateLimitRef = db.collection('rate_limits').doc(payload.deviceId);
  
  try {
    await db.runTransaction(async (transaction) => {
      const doc = await transaction.get(rateLimitRef);
      const now = Date.now();
      
      if (doc.exists) {
        const lastPing = doc.data()?.lastPing || 0;
        if (now - lastPing < 60000) {
          throw new Error('RATE_LIMIT_EXCEEDED');
        }
      }
      transaction.set(rateLimitRef, { lastPing: now }, { merge: true });
    });
  } catch (error: any) {
    if (error.message === 'RATE_LIMIT_EXCEEDED') {
      res.status(429).json({ error: 'Too Many Requests - Max 1 batch/min' });
      return;
    }
    throw error;
  }

  const expireAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 hours TTL

  await db.collection('pressure_readings').add({
    deviceId: payload.deviceId,
    h3Index: payload.h3,
    timestamp: admin.firestore.Timestamp.fromMillis(payload.ts),
    readings: payload.readings,
    delta: payload.delta,
    filtered: payload.filtered,
    filterReason: payload.filterReason,
    receivedAt: admin.firestore.FieldValue.serverTimestamp(),
    processed: false,
    expireAt: admin.firestore.Timestamp.fromDate(expireAt) // Requires Firestore TTL policy or scheduled cleanup
  });

  res.status(200).send({ status: 'ok' });
});

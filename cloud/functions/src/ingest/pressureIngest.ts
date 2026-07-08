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

  // Rate limiting logic (e.g., check Redis or Firestore counter for deviceId)
  // ...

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

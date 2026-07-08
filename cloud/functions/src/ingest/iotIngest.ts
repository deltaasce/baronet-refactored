import * as functions from 'firebase-functions';
import { db } from '../utils/firestoreHelpers';
import { verifyIoTApiKey } from '../utils/authHelpers';
import { latLngToCell } from 'h3-js';

export const iotIngest = functions.https.onRequest(async (req, res) => {
  // 1. Authenticate IoT Device via Header API Key
  const apiKey = req.headers['x-iot-api-key'];
  if (!verifyIoTApiKey(apiKey)) {
    res.status(401).send({ error: 'Unauthorized IoT Device' });
    return;
  }

  const { deviceId, lat, lng, p, t, battery } = req.body;
  
  // 2. Server-side H3 Conversion (ESP32 lacks compute for h3-js)
  const h3Index = latLngToCell(lat, lng, 9); 

  // 3. Write to primary pressure_readings collection (tagged as IoT)
  const readingRef = db.collection('pressure_readings').doc();
  await readingRef.set({
    deviceId: `IOT_${deviceId}`,
    h3Index: h3Index,
    timestamp: new Date(t),
    readings: [{ p: p, t: t }],
    delta: { d: 0, dur: 0, class: 'STABLE' }, // IoT nodes don't compute deltas locally
    filtered: false,
    filterReason: null,
    receivedAt: new Date(),
    processed: false,
    source: 'IOT_SEED_NODE' // Crucial for dashboard filtering
  });

  // 4. Update IoT Device Metadata (Last Ping, Battery)
  await db.collection('iot_devices').doc(deviceId).set({
    h3Index,
    lastPing: new Date(),
    batteryLevel: battery,
    status: 'ACTIVE'
  }, { merge: true });

  res.status(200).send({ status: 'ok' });
});

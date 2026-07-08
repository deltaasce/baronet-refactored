import * as functions from 'firebase-functions';
import { db } from '../utils/firestoreHelpers';
import { polygonToCells } from 'h3-js';

export const ingestNWSAlert = functions.https.onRequest(async (req, res) => {
  const { event, onset, expires, geometry } = req.body;
  
  // 1. Convert NWS Polygon to H3 Resolution 9 indices
  const h3Indices = polygonToCells(geometry.coordinates, 9);

  // 2. Store NWS Alert
  const nwsRef = await db.collection('nws_alerts').add({
    event, onset: new Date(onset), expires: new Date(expires),
    h3Indices, source: 'NWS_OFFICIAL'
  });

  // 3. Retrospective Comparison Logic
  // Find BaroNet alerts in the same H3 indices that occurred BEFORE the NWS onset
  const baronetAlerts = await db.collection('alerts')
    .where('h3Indices', 'array-contains-any', h3Indices)
    .where('timestamp', '<', new Date(onset))
    .orderBy('timestamp', 'desc')
    .limit(1)
    .get();

  if (!baronetAlerts.empty) {
    const baronetAlert = baronetAlerts.docs[0].data();
    const timeDeltaMs = new Date(onset).getTime() - baronetAlert.timestamp.toMillis();
    const earlyWarningMinutes = timeDeltaMs / 60000;

    await db.collection('storm_retrospectives').add({
      nwsAlertId: nwsRef.id,
      baronetAlertId: baronetAlerts.docs[0].id,
      earlyWarningMinutes,
      analyzedAt: new Date()
    });
  }

  res.status(200).send({ status: 'analyzed' });
});

import * as functions from 'firebase-functions';
import { getFirestore } from '../utils/firestoreHelpers';

export const getHistoricalReplays = functions.https.onRequest(async (req, res) => {
  const db = getFirestore();
  const { start, end } = req.query;
  
  const snapshot = await db.collection('grid_aggregations')
    .where('windowStart', '>=', new Date(Number(start)))
    .where('windowStart', '<=', new Date(Number(end)))
    .get();
    
  const replays = snapshot.docs.map((doc: any) => doc.data());
  res.status(200).send(replays);
});

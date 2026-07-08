import * as functions from 'firebase-functions';
import { getFirestore } from '../utils/firestoreHelpers';

export const getRealtimeAggregations = functions.https.onRequest(async (req, res) => {
  const db = getFirestore();
  // Set headers for Server-Sent Events (SSE)
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });
  
  const unsubscribe = db.collection('grid_aggregations')
    .orderBy('windowStart', 'desc')
    .limit(100)
    .onSnapshot((snapshot: any) => {
      const data = snapshot.docs.map((doc: any) => doc.data());
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    });
    
  req.on('close', () => {
    unsubscribe();
  });
});

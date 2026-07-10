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
  
  let lastUpdate = 0;
  let timeoutId: NodeJS.Timeout | null = null;
  let latestData: any = null;

  const unsubscribe = db.collection('grid_aggregations')
    .orderBy('windowStart', 'desc')
    .limit(100)
    .onSnapshot((snapshot: any) => {
      latestData = snapshot.docs.map((doc: any) => doc.data());
      const now = Date.now();
      
      if (now - lastUpdate >= 1000) {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        res.write(`data: ${JSON.stringify(latestData)}\n\n`);
        lastUpdate = now;
      } else if (!timeoutId) {
        timeoutId = setTimeout(() => {
          res.write(`data: ${JSON.stringify(latestData)}\n\n`);
          lastUpdate = Date.now();
          timeoutId = null;
        }, 1000 - (now - lastUpdate));
      }
    });
    
  const keepalive = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 30000);

  req.on('close', () => {
    if (timeoutId) clearTimeout(timeoutId);
    clearInterval(keepalive);
    unsubscribe();
  });
});

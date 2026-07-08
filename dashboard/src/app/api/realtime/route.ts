import { NextResponse } from 'next/server';
import { db } from '@/services/firebaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  // bounds parsing could be added here to filter queries
  // const bounds = searchParams.get('bounds');

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      
      // Firestore onSnapshot listener for real-time grid_aggregations
      const unsubscribe = db.collection('grid_aggregations')
        .where('windowEnd', '>=', new Date(Date.now() - 15 * 60 * 1000)) // Last 15 mins
        .onSnapshot((snapshot) => {
          const data = snapshot.docs.map(doc => {
            const docData = doc.data();
            return {
              id: doc.id,
              ...docData,
              windowStart: docData.windowStart?.toMillis?.() || docData.windowStart,
              windowEnd: docData.windowEnd?.toMillis?.() || docData.windowEnd,
            };
          });
          // Format as Server-Sent Events (SSE)
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        }, (error) => {
          console.error('Firestore snapshot error:', error);
          controller.error(error);
        });

      // Cleanup on client disconnect
      request.signal.addEventListener('abort', () => {
        unsubscribe();
        controller.close();
      });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

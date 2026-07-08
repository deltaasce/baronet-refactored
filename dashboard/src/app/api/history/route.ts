import { NextResponse } from 'next/server';
import { db } from '@/services/firebaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    if (!startParam || !endParam) {
      return NextResponse.json({ error: 'Missing start or end params' }, { status: 400 });
    }

    const start = parseInt(startParam);
    const end = parseInt(endParam);
    
    // bounds parsing omitted for brevity

    const snapshot = await db.collection('grid_aggregations')
      .where('windowStart', '>=', new Date(start))
      .where('windowStart', '<=', new Date(end))
      .orderBy('windowStart')
      .limit(500) // Paginate in production
      .get();

    const data = snapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        windowStart: docData.windowStart?.toMillis?.() || docData.windowStart,
        windowEnd: docData.windowEnd?.toMillis?.() || docData.windowEnd,
      };
    });
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching history:', error);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}

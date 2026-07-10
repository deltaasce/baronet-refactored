import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { Storage } from '@google-cloud/storage';
import { stringify } from 'csv-stringify/sync';

const storage = new Storage();
const BUCKET_NAME = 'baronet-ml-training-data';
const db = admin.firestore();

export const exportTrainingData = functions.pubsub.schedule('0 0 1 * *').onRun(async () => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  
  // 1. Fetch aggregations and ground-truth storm events
  const [aggregationsSnap, stormsSnap] = await Promise.all([
    db.collection('grid_aggregations').where('windowStart', '>=', thirtyDaysAgo).get(),
    db.collection('historical_storms').where('timestamp', '>=', thirtyDaysAgo).get()
  ]);

  const stormEvents = stormsSnap.docs.map(doc => ({
    h3Index: doc.data().h3Index,
    timestamp: doc.data().timestamp.toMillis()
  }));

  const metaCache: Record<string, any> = {};
  const weatherCache: Record<string, any> = {};

  const rows = [];
  for (const doc of aggregationsSnap.docs) {
    const agg = doc.data();
    
    if (!metaCache[agg.h3Index]) {
      const mDoc = await db.collection('grid_metadata').doc(agg.h3Index).get();
      metaCache[agg.h3Index] = mDoc.data() || {};
    }
    if (!weatherCache[agg.h3Index]) {
      const wSnapshot = await db.collection('weather_data')
        .where('h3Index', '==', agg.h3Index)
        .orderBy('timestamp', 'desc')
        .limit(1)
        .get();
      weatherCache[agg.h3Index] = wSnapshot.empty ? {} : wSnapshot.docs[0].data();
    }
    
    const meta = metaCache[agg.h3Index];
    const weather = weatherCache[agg.h3Index];
    const elevation = meta.elevation ?? 15.0;
    const drainageMap: Record<string, number> = { 'POOR': 1, 'MODERATE': 2, 'GOOD': 3 };
    const drainageClassEncoded = drainageMap[meta.drainageClass] ?? 2;
    const temp = weather.temp ?? 22.0;
    const humidity = weather.humidity ?? 80.0;
    const dewPoint = weather.dewPoint ?? 18.0;

    // 2. Labeling Logic
    let label = 'no_storm';
    if (agg.filtered && agg.filterReason === 'ELEVATION_CHANGE') {
      label = 'elevator_noise';
    } else {
      // Check if a storm occurred in this H3 grid within a 2-hour window of the aggregation
      const isStorm = stormEvents.some(storm => 
        storm.h3Index === agg.h3Index && 
        Math.abs(storm.timestamp - agg.windowStart.toMillis()) < 2 * 60 * 60 * 1000
      );
      if (isStorm) label = 'storm';
    }

    // 3. Flatten neighborData for CSV
    const neighborMeanDelta = agg.neighborData && agg.neighborData.length > 0 
      ? agg.neighborData.reduce((sum: number, n: any) => sum + n.meanDelta, 0) / agg.neighborData.length 
      : 0;

    rows.push({
      id: agg.id,
      h3Index: agg.h3Index,
      meanDelta: agg.meanDelta || 0,
      stdDev: agg.stdDev || 0,
      deviceCount: agg.deviceCount || 0,
      maxDelta: agg.maxDelta || 0,
      deltaRate: agg.deltaRate || 0,
      neighborMeanDelta,
      temp,
      humidity,
      dewPoint,
      elevation,
      drainageClassEncoded,
      label
    });
  }

  // 4. Generate CSV and upload to GCS
  const csvContent = stringify(rows, { header: true });
  const fileName = `training_data_${Date.now()}.csv`;
  await storage.bucket(BUCKET_NAME).file(fileName).save(csvContent);
  
  functions.logger.info(`Exported ${rows.length} rows to gs://${BUCKET_NAME}/${fileName}`);
});

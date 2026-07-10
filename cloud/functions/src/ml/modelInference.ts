import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';
import { InferenceSession, Tensor } from 'onnxruntime-node';

// CRITICAL: Load model in global scope to persist across warm invocations
let session: InferenceSession | null = null;
// NOTE: The model must be deployed with the functions (e.g. in the ml_models/ directory)
const MODEL_PATH = path.join(__dirname, '../ml_models/rf_model.onnx');

async function loadModel() {
  if (!session && fs.existsSync(MODEL_PATH)) {
    session = await InferenceSession.create(MODEL_PATH);
    functions.logger.info('ML Model loaded into memory');
  }
}
loadModel();

export const modelInference = functions.firestore
  .document('grid_aggregations/{aggId}')
  .onCreate(async (snap, context) => {
    if (!session) await loadModel();
    if (!session) return functions.logger.error('Model not loaded');

    const agg = snap.data();
    
    // 1. Extract and order features exactly as trained
    const neighborMeanDelta = agg.neighborData && agg.neighborData.length > 0 
      ? agg.neighborData.reduce((sum: number, n: any) => sum + n.meanDelta, 0) / agg.neighborData.length 
      : 0;

    const db = admin.firestore();
    const [metaDoc, weatherSnapshot] = await Promise.all([
      db.collection('grid_metadata').doc(agg.h3Index).get(),
      db.collection('weather_data')
        .where('h3Index', '==', agg.h3Index)
        .orderBy('timestamp', 'desc')
        .limit(1)
        .get()
    ]);
    
    const meta = metaDoc.data() || {};
    const weather = weatherSnapshot.empty ? {} : weatherSnapshot.docs[0].data();

    const elevation = meta.elevation ?? 15.0;
    const drainageMap: Record<string, number> = { 'POOR': 1, 'MODERATE': 2, 'GOOD': 3 };
    const drainageClassEncoded = drainageMap[meta.drainageClass] ?? 2;
    
    const temp = weather.temp ?? 22.0;
    const humidity = weather.humidity ?? 80.0;
    const dewPoint = weather.dewPoint ?? 18.0;

    const meanDelta = agg.meanDelta || 0;
    const stdDev = agg.stdDev || 0;
    const deviceCount = agg.deviceCount || 0;
    const maxDelta = agg.maxDelta || 0;
    const deltaRate = agg.deltaRate || 0;

    const features = new Float32Array([
      meanDelta, stdDev, deviceCount, maxDelta, deltaRate,
      neighborMeanDelta, temp, humidity, dewPoint, elevation, drainageClassEncoded
    ]);

    // 2. Run Inference
    const tensor = new Tensor('float32', features, [1, features.length]);
    const feeds = { [session.inputNames[0]]: tensor };
    const results = await session.run(feeds);
    
    // 3. Extract probability of 'storm' class (index 2 based on training order)
    const probs = results[session.outputNames[0]].data as Float32Array;
    const mlAnomalyScore = probs[2] !== undefined ? probs[2] : 0; 

    // 4. Update document with ML score
    await snap.ref.update({ 
      mlAnomalyScore: mlAnomalyScore,
      mlInferenceAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });

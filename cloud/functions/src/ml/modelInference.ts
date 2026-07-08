import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';
import { InferenceSession, Tensor } from 'onnxruntime-node';

// CRITICAL: Load model in global scope to persist across warm invocations
let session: InferenceSession | null = null;
const MODEL_PATH = path.join(__dirname, '../../../ml/models/rf_model.onnx');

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

    // Mocking weather/metadata fetch for brevity; in production, fetch from grid_metadata and weather_data
    const elevation = 15.0; 
    const drainageClassEncoded = 2; // MODERATE
    const temp = 22.0, humidity = 80.0, dewPoint = 18.0;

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

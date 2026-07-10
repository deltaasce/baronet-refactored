import * as h3 from 'h3-js';
import { db, admin } from '../utils/firestoreHelpers';
import { enrichWithFusion } from '../fusion/dataFusionEngine';
import { getRemoteConfig } from 'firebase-admin/remote-config';

export async function evaluateThreshold(aggId: string, h3Index: string, ruleBasedAnomalyScore: number, meanDelta: number, deviceCount: number, mlAnomalyScore = 0) {
  const { weather, metadata, compositeScore: ruleBasedScore, flashFloodRisk: flashFlood } = await enrichWithFusion(h3Index, meanDelta, ruleBasedAnomalyScore);
  
  // A/B testing logic
  let useMLForAlerts = false;
  try {
    const rc = getRemoteConfig();
    const template = await (rc as any).getServerTemplate();
    const config = template.evaluate();
    useMLForAlerts = config.getBoolean('use_ml_for_alerts');
  } catch (e) {
    console.error("Error fetching remote config", e);
  }


  const finalScore = useMLForAlerts ? mlAnomalyScore : ruleBasedScore;
  
  // 4. Log for retrospective analysis
  await db.collection('ml_ab_testing').add({
    aggId,
    ruleBasedScore,
    mlScore: mlAnomalyScore,
    finalScore,
    usedML: useMLForAlerts,
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });

  // Removed redundant flashFlood evaluation here

  let tier: 'YELLOW' | 'ORANGE' | 'RED' | null = null;
  
  if (finalScore >= 0.85 || flashFlood.isImminent) tier = 'RED';
  else if (finalScore >= 0.6) tier = 'ORANGE';
  else if (finalScore >= 0.4) tier = 'YELLOW';

  if (!tier) return;

  const alertId = `${h3Index}_${Date.now()}`;
  
  await db.collection('alerts').doc(alertId).set({
    alertId,
    h3Indices: [h3Index, ...h3.gridDisk(h3Index, 1)],
    tier,
    score: finalScore,
    meanDelta,
    deviceCount,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 2 * 60 * 60 * 1000)), // 2 hours expiry
    weatherContext: {
      temp: weather.temp,
      humidity: weather.humidity,
      rainProbability: weather.rainProbability,
      windSpeed: weather.windSpeed
    },
    floodRisk: {
      score: metadata.vulnerabilityScore,
      factors: flashFlood.factors
    },
    source: useMLForAlerts ? 'ML_MODEL' : 'AUTOMATED'
  });
}

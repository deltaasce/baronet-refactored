import * as functions from 'firebase-functions';
import { evaluateThreshold } from './thresholdEngine';
import * as h3 from 'h3-js';

export interface GridAggregation {
  id?: string;
  h3Index: string;
  meanDelta: number;
  deviceCount: number;
  stdDev: number;
  mlAnomalyScore?: number;
}

export async function detectAnomalies(
  targetAgg: GridAggregation,
  allAggs: GridAggregation[]
): Promise<{ isAnomaly: boolean; anomalyType: 'SINGLE_GRID' | 'MULTI_GRID' | null; score: number }> {
  const isSingleAnomaly = targetAgg.meanDelta < -3 && targetAgg.deviceCount >= 5 && targetAgg.stdDev < 1.5;

  if (!isSingleAnomaly) {
    return { isAnomaly: false, anomalyType: null, score: 0 };
  }

  // Get neighbors of the target grid
  const neighbors = h3.gridDisk(targetAgg.h3Index, 1);
  
  // Find which neighbors have a single-grid anomaly
  const adjacentAnomalies = allAggs.filter(agg => {
    if (agg.h3Index === targetAgg.h3Index) return false;
    if (!neighbors.includes(agg.h3Index)) return false;
    
    return agg.meanDelta < -3 && agg.deviceCount >= 5 && agg.stdDev < 1.5;
  });

  const isMultiGridAnomaly = adjacentAnomalies.length >= 2; // At least 2 neighbors + target = 3 adjacent

  let score = Math.min(1.0, Math.abs(targetAgg.meanDelta) / 10 + (targetAgg.deviceCount / 100));

  if (isMultiGridAnomaly) {
    score = Math.min(1.0, score + 0.2); // Boost score for multi-grid
    return { isAnomaly: true, anomalyType: 'MULTI_GRID', score };
  } else {
    return { isAnomaly: true, anomalyType: 'SINGLE_GRID', score };
  }
}

export const anomalyDetector = functions.firestore
  .document('grid_aggregations/{aggId}')
  .onUpdate(async (change, context) => {
    const data = change.after.data() as GridAggregation;
    
    // In a real scenario, we would fetch neighbor aggregations from Firestore here
    // For now, we just pass the target aggregation as the only element
    // This is because the actual neighbor fetching logic would require DB calls
    const result = await detectAnomalies(data, [data]);

    if (result.isAnomaly) {
      await evaluateThreshold(context.params.aggId, data.h3Index, result.score, data.meanDelta, data.deviceCount, data.mlAnomalyScore || 0);
    }
    return null;
  });

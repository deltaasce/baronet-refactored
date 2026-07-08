import { detectAnomalies, GridAggregation } from '../../src/aggregation/anomalyDetector';
import * as h3 from 'h3-js';

// Mock Firestore
jest.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({ 
    collection: jest.fn().mockReturnThis(), 
    doc: jest.fn().mockReturnThis(), 
    get: jest.fn() 
  })
}));

describe('anomalyDetector', () => {
  const createMockAgg = (h3Index: string, meanDelta: number, deviceCount: number): GridAggregation => ({
    h3Index,
    meanDelta,
    deviceCount,
    stdDev: 1.0,
  });

  it('should trigger Multi-grid anomaly if 3 adjacent grids drop >3 hPa', async () => {
    // We need to use valid H3 indices for neighbors so h3.gridDisk works
    const centerHex = h3.latLngToCell(37.7749, -122.4194, 9);
    const neighbors = h3.gridDisk(centerHex, 1);

    const mockAggregations = [
      createMockAgg(centerHex, -3.5, 10), // Target grid
      createMockAgg(neighbors[1], -3.2, 8),  // Neighbor 1
      createMockAgg(neighbors[2], -4.0, 12)  // Neighbor 2
    ];
    
    const result = await detectAnomalies(mockAggregations[0], mockAggregations);
    
    expect(result.isAnomaly).toBe(true);
    expect(result.anomalyType).toBe('MULTI_GRID');
    expect(result.score).toBeGreaterThan(0.5); // Depends on formula, but should be high
  });

  it('should trigger Single-grid anomaly if no neighbors drop', async () => {
    const centerHex = h3.latLngToCell(37.7749, -122.4194, 9);

    const mockAggregations = [
      createMockAgg(centerHex, -3.5, 10),
    ];
    
    const result = await detectAnomalies(mockAggregations[0], mockAggregations);
    
    expect(result.isAnomaly).toBe(true);
    expect(result.anomalyType).toBe('SINGLE_GRID');
  });

  it('should not trigger anomaly if delta is > -3', async () => {
    const centerHex = h3.latLngToCell(37.7749, -122.4194, 9);

    const mockAggregations = [
      createMockAgg(centerHex, -2.5, 10),
    ];
    
    const result = await detectAnomalies(mockAggregations[0], mockAggregations);
    
    expect(result.isAnomaly).toBe(false);
  });
});

import { ElevationFilter } from '../../src/services/barometer/ElevationFilter';
import { AltitudeTracker } from '../../src/services/location/AltitudeTracker';
import { PressureBatch } from '../../src/types/pressure';

// Mock AltitudeTracker
jest.mock('../../src/services/location/AltitudeTracker', () => ({
  AltitudeTracker: {
    getAltitudeDelta: jest.fn()
  }
}));

describe('ElevationFilter', () => {
  it('should pass batch if altitude delta is below threshold', () => {
    (AltitudeTracker.getAltitudeDelta as jest.Mock).mockReturnValue(2.0);
    const mockBatch: PressureBatch = { readings: [], deviceId: 'test-device', h3Index: 'test-h3' };
    
    const result = ElevationFilter.checkBatch(mockBatch);
    expect(result.passes).toBe(true);
    expect(result.filteredReason).toBeUndefined();
  });

  it('should reject batch if altitude delta exceeds threshold', () => {
    (AltitudeTracker.getAltitudeDelta as jest.Mock).mockReturnValue(4.0); // > 3 meters
    const mockBatch: PressureBatch = { readings: [], deviceId: 'test-device', h3Index: 'test-h3' };
    
    const result = ElevationFilter.checkBatch(mockBatch);
    expect(result.passes).toBe(false);
    expect(result.filteredReason).toBe('ELEVATION_CHANGE');
  });
});

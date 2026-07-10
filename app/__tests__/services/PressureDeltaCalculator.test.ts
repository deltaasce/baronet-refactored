import { PressureDeltaCalculator } from '../../src/services/barometer/PressureDeltaCalculator';
import { PressureReading } from '../../src/types/pressure';

jest.mock('@react-native-firebase/remote-config', () => ({
  __esModule: true,
  default: () => ({
    setDefaults: jest.fn(),
    fetchAndActivate: jest.fn(),
    getValue: jest.fn((key) => {
      const defaults: Record<string, number> = {
        'threshold_notable': 1.0,
        'threshold_severe': 3.0,
        'threshold_extreme': 6.0
      };
      return {
        asNumber: () => defaults[key] || 0
      };
    })
  })
}));

function generateMockReadings(startPressure: number, endPressure: number, durationMins: number): PressureReading[] {
  const readings: PressureReading[] = [];
  const count = durationMins * 12; // assuming 1 reading every 5 seconds (12 per min)
  const now = Date.now();
  const startTime = now - durationMins * 60 * 1000;
  
  for (let i = 0; i <= count; i++) {
    const progress = i / count;
    readings.push({
      pressure: startPressure + (endPressure - startPressure) * progress,
      timestamp: startTime + (i * 5000)
    });
  }
  return readings;
}

describe('PressureDeltaCalculator', () => {
  it('should classify a -4.0 hPa drop as SEVERE', () => {
    // We simulate a 30 min window where it was 1013 for the first 15 mins
    // and dropped to 1005 in the last 15 mins, resulting in a mean drop of -4 hPa.
    const startReadings = generateMockReadings(1013.0, 1013.0, 15);
    const dropReadings = generateMockReadings(1013.0, 1005.0, 15);
    
    // Adjust timestamps without mutating the reference during iteration
    const now = Date.now();
    const start0 = startReadings[0].timestamp;
    startReadings.forEach(r => r.timestamp = now - 30 * 60 * 1000 + (r.timestamp - start0));
    
    const drop0 = dropReadings[0].timestamp;
    dropReadings.forEach(r => r.timestamp = now - 15 * 60 * 1000 + (r.timestamp - drop0));

    const mockReadings = [...startReadings, ...dropReadings];
    const result = PressureDeltaCalculator.calculate(mockReadings);
    
    expect(result.deltaHPa).toBeCloseTo(-4.0, 1);
    expect(result.classification).toBe('SEVERE');
  });

  it('should classify a stable pressure (<1 hPa) as STABLE', () => {
    const startReadings = generateMockReadings(1013.0, 1013.0, 15);
    const dropReadings = generateMockReadings(1013.0, 1012.5, 15);
    
    const now = Date.now();
    const start0 = startReadings[0].timestamp;
    startReadings.forEach(r => r.timestamp = now - 30 * 60 * 1000 + (r.timestamp - start0));
    
    const drop0 = dropReadings[0].timestamp;
    dropReadings.forEach(r => r.timestamp = now - 15 * 60 * 1000 + (r.timestamp - drop0));

    const mockReadings = [...startReadings, ...dropReadings];
    const result = PressureDeltaCalculator.calculate(mockReadings);
    expect(result.classification).toBe('STABLE');
  });
});

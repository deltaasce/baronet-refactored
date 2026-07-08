import { PressureDeltaCalculator } from '../../src/services/barometer/PressureDeltaCalculator';
import { PressureReading } from '../../src/types/pressure';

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
    // and dropped to 1009 in the last 15 mins.
    const startReadings = generateMockReadings(1013.0, 1013.0, 15);
    const dropReadings = generateMockReadings(1013.0, 1009.0, 15);
    // Adjust timestamps
    const now = Date.now();
    startReadings.forEach(r => r.timestamp = now - 30 * 60 * 1000 + (r.timestamp - startReadings[0].timestamp));
    dropReadings.forEach(r => r.timestamp = now - 15 * 60 * 1000 + (r.timestamp - dropReadings[0].timestamp));

    const mockReadings = [...startReadings, ...dropReadings];
    const result = PressureDeltaCalculator.calculate(mockReadings);
    
    expect(result.deltaHPa).toBeCloseTo(-4.0, 1);
    expect(result.classification).toBe('SEVERE');
  });

  it('should classify a stable pressure (<1 hPa) as STABLE', () => {
    const startReadings = generateMockReadings(1013.0, 1013.0, 15);
    const dropReadings = generateMockReadings(1013.0, 1012.5, 15);
    const now = Date.now();
    startReadings.forEach(r => r.timestamp = now - 30 * 60 * 1000 + (r.timestamp - startReadings[0].timestamp));
    dropReadings.forEach(r => r.timestamp = now - 15 * 60 * 1000 + (r.timestamp - dropReadings[0].timestamp));

    const mockReadings = [...startReadings, ...dropReadings];
    const result = PressureDeltaCalculator.calculate(mockReadings);
    expect(result.classification).toBe('STABLE');
  });
});

import { PressureReading, PressureDelta, Trend, DeltaClassification } from '../../types/pressure';

export class PressureDeltaCalculator {
  static calculate(readings: PressureReading[]): PressureDelta {
    if (readings.length < 2) {
      return {
        deltaHPa: 0,
        durationMs: 0,
        startPressure: readings[0]?.pressure || 0,
        endPressure: readings[0]?.pressure || 0,
        trend: 'stable',
        classification: 'STABLE'
      };
    }

    // Sort readings by timestamp
    const sorted = [...readings].sort((a, b) => a.timestamp - b.timestamp);
    const latestTime = sorted[sorted.length - 1].timestamp;

    // Current 15 min window
    const currentWindowStart = latestTime - 15 * 60 * 1000;
    const currentWindowReadings = sorted.filter(r => r.timestamp >= currentWindowStart);

    // Previous 15 min window (15 to 30 mins ago)
    const prevWindowEnd = currentWindowStart;
    const prevWindowStart = prevWindowEnd - 15 * 60 * 1000;
    const prevWindowReadings = sorted.filter(r => r.timestamp >= prevWindowStart && r.timestamp < prevWindowEnd);

    const getMean = (arr: PressureReading[]) => 
      arr.length > 0 ? arr.reduce((sum, r) => sum + r.pressure, 0) / arr.length : 0;

    let currentMean = getMean(currentWindowReadings);
    let prevMean = getMean(prevWindowReadings);

    // If we don't have a previous window, just use the first available reading
    if (prevWindowReadings.length === 0) {
      prevMean = sorted[0].pressure;
    }
    if (currentWindowReadings.length === 0) {
      currentMean = sorted[sorted.length - 1].pressure;
    }

    const deltaHPa = currentMean - prevMean;
    const absDelta = Math.abs(deltaHPa);
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const thresholds = require('../config/RemoteConfigService').RemoteConfigService.getThresholds();

    let classification: DeltaClassification = 'STABLE';
    if (absDelta >= thresholds.extreme) classification = 'EXTREME';
    else if (absDelta >= thresholds.severe) classification = 'SEVERE';
    else if (absDelta >= thresholds.notable) classification = 'NOTABLE';

    let trend: Trend = 'stable';
    if (deltaHPa <= -1) trend = 'falling';
    else if (deltaHPa >= 1) trend = 'rising';

    const durationMs = latestTime - sorted[0].timestamp;

    return {
      deltaHPa,
      durationMs,
      startPressure: prevMean,
      endPressure: currentMean,
      trend,
      classification
    };
  }
}

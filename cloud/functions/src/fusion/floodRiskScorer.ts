import { WeatherData } from '../types/weather';
import { GridMetadata } from '../types/metadata';

export function evaluateFlashFloodRisk(
  meanDelta: number, 
  weather: WeatherData, 
  metadata: GridMetadata
): { isImminent: boolean, factors: string[] } {
  const factors: string[] = [];
  
  if (meanDelta < -3.0) factors.push('severe_pressure_drop');
  if (weather.humidity > 85) factors.push('high_humidity');
  if (metadata.elevation < 20) factors.push('low_elevation');
  if (metadata.drainageClass === 'POOR' || metadata.drainageClass === 'VERY_POOR') factors.push('poor_drainage');

  // Require at least 3 critical factors including pressure drop
  const isImminent = factors.includes('severe_pressure_drop') && factors.length >= 3;

  return { isImminent, factors };
}

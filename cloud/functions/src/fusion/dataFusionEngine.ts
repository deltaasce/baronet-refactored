import { WeatherData } from '../types/weather';
import { GridMetadata } from '../types/metadata';

export function computeCompositeRiskScore(
  anomalyScore: number, 
  weather: WeatherData, 
  metadata: GridMetadata
): number {
  // Weather instability score (0 to 1)
  let weatherInstabilityScore = 0;
  if (weather.humidity > 85) weatherInstabilityScore += 0.4;
  if (weather.rainProbability > 0.7) weatherInstabilityScore += 0.4;
  if (weather.dewPoint > 20) weatherInstabilityScore += 0.2;

  // Weighted Formula
  const riskScore = (anomalyScore * 0.5) + 
                    (weatherInstabilityScore * 0.25) + 
                    (metadata.vulnerabilityScore * 0.25);
                    
  return Math.min(riskScore, 1.0);
}

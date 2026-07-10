import { WeatherData } from '../types/weather';
import { GridMetadata } from '../types/metadata';
import { getCachedWeather } from '../weather/weatherCache';
import { getGridMetadata } from './gisService';
import { evaluateFlashFloodRisk } from './floodRiskScorer';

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

export async function enrichWithFusion(h3Index: string, meanDelta: number, anomalyScore: number) {
  let weather = await getCachedWeather(h3Index);
  if (!weather || !weather.temp) {
    // Use risk-neutral defaults: don't dampen anomaly score
    weather = {
      temp: 20, humidity: anomalyScore > 0.5 ? 85 : 50, dewPoint: anomalyScore > 0.5 ? 20 : 10,
      windSpeed: 0, windDirection: 0, conditions: 'unknown', rainProbability: anomalyScore > 0.5 ? 0.7 : 0
    };
  }
  
  const metadata = await getGridMetadata(h3Index);
  
  const compositeScore = computeCompositeRiskScore(anomalyScore, weather, metadata);
  const flashFloodRisk = evaluateFlashFloodRisk(meanDelta, weather, metadata);
  
  return {
    weather,
    metadata,
    compositeScore,
    flashFloodRisk
  };
}

import { db } from '../utils/firestoreHelpers';
import { latLngToCell, gridDisk, cellToChildren } from 'h3-js';
import { WeatherData } from '../types/weather';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function getCachedWeather(h3Index: string): Promise<WeatherData | null> {
  const now = Date.now();
  const snapshot = await db.collection('weather_data')
    .where('h3Index', '==', h3Index)
    .where('timestamp', '>', new Date(now - CACHE_TTL_MS))
    .limit(1)
    .get();

  if (!snapshot.empty) {
    return snapshot.docs[0].data() as WeatherData;
  }
  return null;
}

export async function cacheWeatherBatch(centerLat: number, centerLng: number, weatherPayload: any) {
  // Get all H3 cells within ~25km radius (approx resolution 5 hex, then get children res 9)
  const origin = latLngToCell(centerLat, centerLng, 5);
  const disk = gridDisk(origin, 1); 
  const res9Cells = disk.flatMap(h => cellToChildren(h, 9));

  const batch = db.batch();
  const ts = new Date();
  
  res9Cells.forEach(h3Index => {
    const ref = db.collection('weather_data').doc(`${h3Index}_${ts.getTime()}`);
    batch.set(ref, {
      h3Index,
      timestamp: ts,
      temp: weatherPayload.temp,
      humidity: weatherPayload.humidity,
      dewPoint: weatherPayload.dew_point,
      windSpeed: weatherPayload.wind_speed,
      windDirection: weatherPayload.wind_deg,
      rainProbability: weatherPayload.pop || 0,
      conditions: weatherPayload.weather[0].main.toLowerCase(),
      source: 'OPENWEATHER'
    });
  });
  
  await batch.commit();
}

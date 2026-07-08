import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../utils/firestoreHelpers';
import { cacheWeatherBatch, getCachedWeather } from './weatherCache';
import { cellToLatLng } from 'h3-js';
import axios from 'axios';

export const weatherFetcher = onSchedule('every 30 minutes', async (event) => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  
  // Find active grids
  const activeGrids = await db.collection('grid_aggregations')
    .where('windowEnd', '>', oneHourAgo)
    .get();

  const coordsToFetch = new Map<string, {lat: number, lng: number}>();

  for (const doc of activeGrids.docs) {
    const h3Index = doc.data().h3Index;
    const cached = await getCachedWeather(h3Index);
    if (!cached) {
      const [lat, lng] = cellToLatLng(h3Index);
      // Simple clustering: round to 2 decimal places (~11km)
      const clusterKey = `${lat.toFixed(2)}_${lng.toFixed(2)}`;
      if (!coordsToFetch.has(clusterKey)) {
        coordsToFetch.set(clusterKey, { lat, lng });
      }
    }
  }

  // Fetch and Cache
  for (const [_, coords] of coordsToFetch) {
    try {
      const response = await axios.get(`https://api.openweathermap.org/data/3.0/onecall`, {
        params: {
          lat: coords.lat,
          lon: coords.lng,
          appid: process.env.OPENWEATHER_API_KEY,
          units: 'metric'
        }
      });
      await cacheWeatherBatch(coords.lat, coords.lng, response.data.current);
    } catch (error) {
      console.error(`Failed to fetch weather for ${coords.lat},${coords.lng}`, error);
    }
  }
});

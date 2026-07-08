import { onRequest } from 'firebase-functions/v2/https';
import { getCachedWeather } from './weatherCache';

export const getWeather = onRequest(async (req, res) => {
  const h3Index = req.query.h3 as string;
  if (!h3Index) {
    res.status(400).send({ error: 'Missing h3 parameter' });
    return;
  }

  try {
    const weather = await getCachedWeather(h3Index);
    if (weather) {
      res.status(200).send(weather);
    } else {
      res.status(404).send({ error: 'Weather not found for this H3 index in cache' });
    }
  } catch (error) {
    console.error('Error fetching weather:', error);
    res.status(500).send({ error: 'Internal server error' });
  }
});

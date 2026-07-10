import { WeatherData } from '../../types/weather';
import axios from 'axios';

const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast';

function wmoCodeToCondition(code: number): string {
  if (code === 0 || code === 1) return 'Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code >= 45 && code <= 48) return 'Foggy';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if (code >= 56 && code <= 57) return 'Freezing Drizzle';
  if (code >= 61 && code <= 65) return 'Rain';
  if (code >= 66 && code <= 67) return 'Freezing Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Clear';
}

export const WeatherApiService = {
  async fetchWeather(h3Index: string, lat?: number, lng?: number): Promise<WeatherData> {
    if (!lat || !lng) {
      throw new Error('Lat/Lng required for weather fetch');
    }

    const url = `${OPEN_METEO_BASE}?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,wind_speed_10m,wind_gusts_10m&wind_speed_unit=kmh&timezone=auto`;
    
    const res = await axios.get(url, { timeout: 10000 });
    
    if (!res.data?.current) {
      throw new Error('Invalid Open-Meteo response');
    }

    const current = res.data.current;
    const cond = wmoCodeToCondition(current.weather_code ?? 0);

    return {
      temp: current.temperature_2m ?? 30,
      humidity: current.relative_humidity_2m ?? 70,
      dewPoint: (current.temperature_2m ?? 30) - ((100 - (current.relative_humidity_2m ?? 70)) / 5),
      conditions: cond,
      rainProbability: current.precipitation_probability ?? (current.precipitation > 0 ? Math.min(current.precipitation * 10, 100) : 0),
      windSpeed: current.wind_speed_10m ?? 0,
      visibility: 10000,
    };
  },

  async fetchWeatherByCoords(lat: number, lng: number): Promise<WeatherData> {
    return this.fetchWeather('', lat, lng);
  },
};

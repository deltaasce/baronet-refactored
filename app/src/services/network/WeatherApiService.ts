import { apiClient } from './ApiClient';
import { WeatherData } from '../../types/weather';

export const WeatherApiService = {
  async fetchWeather(h3Index: string): Promise<WeatherData> {
    const response = await apiClient.get(`/weather?h3=${h3Index}`);
    return response.data;
  }
};

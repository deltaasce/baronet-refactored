import { useState, useEffect, useCallback } from 'react';
import { useWeatherStore } from '../store/useWeatherStore';
import { WeatherApiService } from '../services/network/WeatherApiService';

/**
 * Hook that fetches weather data from WeatherApiService and populates useWeatherStore.
 * Falls back gracefully if no h3Index is available.
 */
export const useWeather = (h3Index?: string) => {
  const weather = useWeatherStore((state) => state.currentWeather);
  const setWeather = useWeatherStore((state) => state.setWeather);
  const setLoading = useWeatherStore((state) => state.setLoading);
  const setError = useWeatherStore((state) => state.setError);
  const isLoading = useWeatherStore((state) => state.isLoading);

  const fetchWeather = useCallback(async () => {
    if (!h3Index) return;
    
    try {
      setLoading(true);
      const data = await WeatherApiService.fetchWeather(h3Index);
      setWeather({
        ...data,
        fetchedAt: Date.now(),
      });
    } catch (err: any) {
      console.warn('Weather fetch failed:', err?.message);
      setError('Unable to fetch weather data');
    }
  }, [h3Index, setWeather, setLoading, setError]);

  useEffect(() => {
    fetchWeather();
    // Refresh every 10 minutes
    const interval = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchWeather]);

  return {
    weather,
    isLoading,
    refetch: fetchWeather,
  };
};

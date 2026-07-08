import { create } from 'zustand';
import { WeatherData } from '../types/weather';

interface WeatherState {
  currentWeather: WeatherData | null;
  setWeather: (weather: WeatherData) => void;
}

export const useWeatherStore = create<WeatherState>((set) => ({
  currentWeather: null,
  setWeather: (weather) => set({ currentWeather: weather }),
}));

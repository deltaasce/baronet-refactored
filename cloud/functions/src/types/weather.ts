export interface WeatherData {
  temp: number;
  humidity: number;
  dewPoint: number;
  windSpeed: number;
  windDirection: number;
  conditions: string;
  rainProbability: number;
  source?: string;
  timestamp?: any;
  h3Index?: string;
}

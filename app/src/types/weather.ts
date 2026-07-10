export interface WeatherData {
  temp: number;
  humidity: number;
  dewPoint: number;
  conditions: string;
  rainProbability: number;
  windSpeed?: number;
  visibility?: number;
  icon?: string;
  fetchedAt?: number;
}

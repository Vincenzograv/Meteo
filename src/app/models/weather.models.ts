// src/app/models/weather.models.ts
export interface CityConfig {
  name: string;
  latitude: number;
  longitude: number;
}

export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
    interval: number;
    temperature_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  current_units?: {
    temperature_2m: string;
    wind_speed_10m: string;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
}

export interface WeatherViewModel {
  city: string;
  temperature: number;
  temperatureUnit: string;
  windSpeed: number;
  windSpeedUnit: string;
  weatherCode: number;
  weatherLabel: string;
  updatedAt: string;
  forecast: Array<{
    date: string;
    min: number;
    max: number;
    weatherCode: number;
    weatherLabel: string;
  }>;
  source: 'api' | 'cache';
}

export interface WeatherError {
  message: string;
  status?: number;
  type: 'http' | 'network' | 'unknown';
}
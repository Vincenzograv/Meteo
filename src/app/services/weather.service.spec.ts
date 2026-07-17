import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WeatherService } from './weather.service';
import { CityConfig } from '../models/weather.models';

describe('WeatherService', () => {
  let service: WeatherService;
  let httpTesting: HttpTestingController;

  const city: CityConfig = {
    name: 'Salerno',
    latitude: 40.6824,
    longitude: 14.7681
  };

  const mockResponse = {
    latitude: 40.6824,
    longitude: 14.7681,
    timezone: 'Europe/Rome',
    current: {
      time: '2026-07-17T10:00',
      interval: 900,
      temperature_2m: 29.4,
      wind_speed_10m: 12.1,
      weather_code: 0
    },
    current_units: {
      temperature_2m: '°C',
      wind_speed_10m: 'km/h'
    },
    daily: {
      time: ['2026-07-17', '2026-07-18', '2026-07-19'],
      weather_code: [0, 2, 61],
      temperature_2m_max: [31.2, 30.5, 27.1],
      temperature_2m_min: [22.4, 21.8, 20.3]
    }
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        WeatherService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(WeatherService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('should fetch weather data and map response correctly', async () => {
    const promise = firstValueFrom(service.getWeatherByCity(city));

    const req = httpTesting.expectOne((request) =>
      request.url === 'https://api.open-meteo.com/v1/forecast'
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('latitude')).toBe('40.6824');
    expect(req.request.params.get('longitude')).toBe('14.7681');
    expect(req.request.params.get('timezone')).toBe('auto');

    req.flush(mockResponse);

    const result = await promise;
    expect(result.city).toBe('Salerno');
    expect(result.temperature).toBe(29.4);
    expect(result.weatherLabel).toBe('Sereno');
    expect(result.forecast.length).toBe(3);
    expect(result.source).toBe('api');
  });

  it('should return a mapped http error when api fails', async () => {
    const promise = firstValueFrom(service.getWeatherByCity(city));

    const req = httpTesting.expectOne((request) =>
      request.url === 'https://api.open-meteo.com/v1/forecast'
    );

    req.flush(
      { error: true, reason: 'Invalid latitude' },
      { status: 400, statusText: 'Bad Request' }
    );

    await expect(promise).rejects.toMatchObject({
      type: 'http',
      status: 400,
      message: 'Invalid latitude'
    });
  });

  it('should return cached data without a second http call', async () => {
    const firstPromise = firstValueFrom(service.getWeatherByCity(city));

    const req = httpTesting.expectOne((request) =>
      request.url === 'https://api.open-meteo.com/v1/forecast'
    );

    req.flush(mockResponse);

    const firstResult = await firstPromise;
    expect(firstResult.source).toBe('api');

    const secondResult = await firstValueFrom(service.getWeatherByCity(city));
    expect(secondResult.source).toBe('cache');

    httpTesting.expectNone('https://api.open-meteo.com/v1/forecast');
  });
});
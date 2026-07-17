// src/app/services/weather.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  CityConfig,
  OpenMeteoResponse,
  WeatherError,
  WeatherViewModel
} from '../models/weather.models';

interface CacheEntry {
  timestamp: number;
  data: WeatherViewModel;
}

@Injectable({
  providedIn: 'root'
})
export class WeatherService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://api.open-meteo.com/v1/forecast';
  private readonly cachePrefix = 'weather-cache:';
  private readonly cacheTtlMs = 10 * 60 * 1000; // 10 minuti

  getWeatherByCity(city: CityConfig): Observable<WeatherViewModel> {
    this.validateCoordinates(city.latitude, city.longitude);

    const cached = this.getFromCache(city.name);
    if (cached) {
      return of({ ...cached, source: 'cache' });
    }

    const params = new HttpParams()
      .set('latitude', city.latitude)
      .set('longitude', city.longitude)
      .set('current', 'temperature_2m,weather_code,wind_speed_10m')
      .set('daily', 'weather_code,temperature_2m_max,temperature_2m_min')
      .set('timezone', 'auto')
      .set('forecast_days', 3);

    return this.http.get<OpenMeteoResponse>(this.apiUrl, { params }).pipe(
      map((response) => this.toViewModel(city.name, response)),
      tap((data) => this.saveToCache(city.name, data)),
      catchError((error) => throwError(() => this.mapError(error)))
    );
  }

  getWeatherForCities(cities: CityConfig[]): Observable<WeatherViewModel[]> {
    if (!cities.length) {
      return of([]);
    }

    return new Observable<WeatherViewModel[]>((subscriber) => {
      const results: WeatherViewModel[] = [];
      let completed = 0;
      let failed = false;

      cities.forEach((city, index) => {
        this.getWeatherByCity(city).subscribe({
          next: (data) => {
            results[index] = data;
          },
          error: (err) => {
            if (!failed) {
              failed = true;
              subscriber.error(err);
            }
          },
          complete: () => {
            completed++;
            if (completed === cities.length && !failed) {
              subscriber.next(results);
              subscriber.complete();
            }
          }
        });
      });
    });
  }

  clearCache(cityName?: string): void {
    if (cityName) {
      localStorage.removeItem(this.buildCacheKey(cityName));
      return;
    }

    Object.keys(localStorage)
      .filter((key) => key.startsWith(this.cachePrefix))
      .forEach((key) => localStorage.removeItem(key));
  }

  private toViewModel(city: string, response: OpenMeteoResponse): WeatherViewModel {
    if (!response.current || !response.daily || !response.current_units) {
      throw {
        message: 'Risposta API incompleta o non valida.',
        type: 'unknown'
      } as WeatherError;
    }

    return {
      city,
      temperature: response.current.temperature_2m,
      temperatureUnit: response.current_units.temperature_2m,
      windSpeed: response.current.wind_speed_10m,
      windSpeedUnit: response.current_units.wind_speed_10m,
      weatherCode: response.current.weather_code,
      weatherLabel: this.mapWeatherCode(response.current.weather_code),
      updatedAt: response.current.time,
      source: 'api',
      forecast: response.daily.time.map((date, index) => ({
        date,
        min: response.daily!.temperature_2m_min[index],
        max: response.daily!.temperature_2m_max[index],
        weatherCode: response.daily!.weather_code[index],
        weatherLabel: this.mapWeatherCode(response.daily!.weather_code[index])
      }))
    };
  }

  private mapWeatherCode(code: number): string {
    const map: Record<number, string> = {
      0: 'Sereno',
      1: 'Prevalentemente sereno',
      2: 'Parzialmente nuvoloso',
      3: 'Coperto',
      45: 'Nebbia',
      48: 'Nebbia intensa',
      51: 'Pioviggine leggera',
      53: 'Pioviggine moderata',
      55: 'Pioviggine intensa',
      61: 'Pioggia leggera',
      63: 'Pioggia moderata',
      65: 'Pioggia intensa',
      71: 'Neve leggera',
      73: 'Neve moderata',
      75: 'Neve intensa',
      80: 'Rovesci leggeri',
      81: 'Rovesci moderati',
      82: 'Rovesci forti',
      95: 'Temporale'
    };

    return map[code] ?? 'Condizione non disponibile';
  }

  private mapError(error: unknown): WeatherError {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return {
          message: 'Errore di rete o server non raggiungibile.',
          type: 'network',
          status: 0
        };
      }

      return {
        message: error.error?.reason || 'Errore durante il recupero dei dati meteo.',
        type: 'http',
        status: error.status
      };
    }

    return {
      message: 'Errore imprevisto.',
      type: 'unknown'
    };
  }

  private validateCoordinates(latitude: number, longitude: number): void {
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      throw new Error('Coordinate non valide.');
    }
  }

  private buildCacheKey(cityName: string): string {
    return `${this.cachePrefix}${cityName.toLowerCase()}`;
  }

  private getFromCache(cityName: string): WeatherViewModel | null {
    const raw = localStorage.getItem(this.buildCacheKey(cityName));
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as CacheEntry;
      const isExpired = Date.now() - parsed.timestamp > this.cacheTtlMs;
      if (isExpired) {
        localStorage.removeItem(this.buildCacheKey(cityName));
        return null;
      }
      return parsed.data;
    } catch {
      localStorage.removeItem(this.buildCacheKey(cityName));
      return null;
    }
  }

  private saveToCache(cityName: string, data: WeatherViewModel): void {
    const payload: CacheEntry = {
      timestamp: Date.now(),
      data: { ...data, source: 'api' }
    };

    localStorage.setItem(this.buildCacheKey(cityName), JSON.stringify(payload));
  }
}
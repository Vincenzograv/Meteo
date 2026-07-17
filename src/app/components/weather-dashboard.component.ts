// src/app/components/weather-dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeatherService } from '../services/weather.service';
import { CityConfig, WeatherError, WeatherViewModel } from '../models/weather.models';

@Component({
  selector: 'app-weather-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './weather-dashboard.component.html',
  styleUrl: './weather-dashboard.component.css'
})
export class WeatherDashboardComponent implements OnInit {
  cities: CityConfig[] = [
    { name: 'Salerno', latitude: 40.6824, longitude: 14.7681 },
    { name: 'Roma', latitude: 41.9028, longitude: 12.4964 },
    { name: 'Milano', latitude: 45.4642, longitude: 9.1900 }
  ];

  weatherCards: WeatherViewModel[] = [];
  loading = false;
  error: WeatherError | null = null;

  constructor(private weatherService: WeatherService) {}

  ngOnInit(): void {
    this.loadWeather();
  }

  loadWeather(): void {
    this.loading = true;
    this.error = null;

    this.weatherService.getWeatherForCities(this.cities).subscribe({
      next: (data) => {
        this.weatherCards = data;
        this.loading = false;
      },
      error: (err: WeatherError) => {
        this.error = err;
        this.loading = false;
      }
    });
  }

  retry(): void {
    this.weatherService.clearCache();
    this.loadWeather();
  }

  trackByCity(_: number, item: WeatherViewModel): string {
    return item.city;
  }
}
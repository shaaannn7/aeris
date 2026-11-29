"use client";

import React from "react";
import { Thermometer, Droplets, Wind, Sun, Gauge, Navigation } from "lucide-react";
import { CurrentWeather } from "@/types/environment";

interface CompactWeatherPanelProps {
  weather: CurrentWeather;
}

function getCardinalDirection(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export function CompactWeatherPanel({ weather }: CompactWeatherPanelProps) {
  const feelsLike =
    weather.apparentTemperatureC !== undefined
      ? Math.round(weather.apparentTemperatureC)
      : Math.round(weather.temperatureC);

  const humidityLabel =
    weather.relativeHumidity < 30
      ? "Crisp dry air"
      : weather.relativeHumidity < 60
        ? "Balanced humidity"
        : "Noticeably humid";

  const breezeLabel =
    weather.windSpeedKmh >= 15
      ? "Steady fresh airflow"
      : weather.windSpeedKmh >= 6
        ? "Gentle breeze"
        : "Still & calm";

  const cardinalWind = getCardinalDirection(weather.windDirectionDeg);

  const uvDescription =
    weather.uvIndex !== undefined
      ? weather.uvIndex >= 8
        ? "Very high sun"
        : weather.uvIndex >= 5
          ? "Moderate-high sun"
          : weather.uvIndex >= 3
            ? "Moderate sun"
            : "Low sun intensity"
      : null;

  const uvProgressPct =
    weather.uvIndex !== undefined ? Math.min(100, Math.max(8, (weather.uvIndex / 11) * 100)) : 0;

  return (
    <section
      aria-label="Outdoor weather comfort"
      className="atmosphere-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-accent/12 border border-accent/25 flex items-center justify-center text-accent">
            <Thermometer className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Outdoor Comfort</h2>
            <p className="text-xs text-foreground-muted">{weather.conditionDescription}</p>
          </div>
        </div>

        {/* Live Wind Compass Rose */}
        <div
          className="atmosphere-well rounded-full w-11 h-11 flex items-center justify-center relative shrink-0"
          title={`Wind heading ${cardinalWind} (${Math.round(weather.windDirectionDeg)}°)`}
        >
          <span
            className="text-[8px] font-semibold text-foreground-muted absolute top-0.5"
            aria-hidden="true"
          >
            N
          </span>
          <Navigation
            className="w-3.5 h-3.5 text-accent transition-transform duration-500"
            style={{ transform: `rotate(${weather.windDirectionDeg}deg)` }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Temperature Hero */}
      <div className="flex items-end justify-between gap-4 py-1">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold tracking-tight text-foreground tabular-nums">
              {Math.round(weather.temperatureC)}°
            </span>
            <span className="text-base text-foreground-muted font-medium">C</span>
          </div>
          <p className="text-xs text-foreground-secondary mt-1 tabular-nums">
            Feels like {feelsLike}°C outdoors
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent/12 border border-accent/25 text-xs font-medium text-accent">
          <Wind className="w-3 h-3" aria-hidden="true" />
          <span>{weather.windSpeedKmh >= 10 ? "Clearing breeze" : "Light air"}</span>
        </span>
      </div>

      {/* Soft Glass Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] text-foreground-muted">
            <Droplets className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>Humidity</span>
          </div>
          <div className="text-lg font-semibold text-foreground tabular-nums">
            {weather.relativeHumidity}%
          </div>
          <span className="text-[11px] text-foreground-secondary block truncate">
            {humidityLabel}
          </span>
        </div>

        <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-foreground-muted">
            <span className="inline-flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>Breeze</span>
            </span>
            <span className="font-medium text-accent">{cardinalWind}</span>
          </div>
          <div className="text-lg font-semibold text-foreground tabular-nums">
            {weather.windSpeedKmh}{" "}
            <span className="text-xs font-normal text-foreground-muted">km/h</span>
          </div>
          <span className="text-[11px] text-foreground-secondary block truncate">
            {breezeLabel}
          </span>
        </div>

        {weather.uvIndex !== undefined && (
          <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] text-foreground-muted">
              <Sun className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>UV Index</span>
            </div>
            <div className="text-lg font-semibold text-foreground tabular-nums">
              {weather.uvIndex.toFixed(1)}
            </div>
            <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent via-aeris-warning to-aeris-danger"
                style={{ width: `${uvProgressPct}%` }}
              />
            </div>
            <span className="text-[11px] text-foreground-secondary block truncate">
              {uvDescription}
            </span>
          </div>
        )}

        {weather.surfacePressureHpa !== undefined && (
          <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] text-foreground-muted">
              <Gauge className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>Air Pressure</span>
            </div>
            <div className="text-lg font-semibold text-foreground tabular-nums">
              {Math.round(weather.surfacePressureHpa)}{" "}
              <span className="text-xs font-normal text-foreground-muted">hPa</span>
            </div>
            <span className="text-[11px] text-foreground-secondary block truncate">
              {weather.surfacePressureHpa > 1015 ? "High pressure calm" : "Active sky circulation"}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

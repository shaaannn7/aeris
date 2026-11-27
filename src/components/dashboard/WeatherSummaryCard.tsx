"use client";

import React from "react";
import { Thermometer, Droplets, Wind, Compass, CloudSun, Eye } from "lucide-react";
import { CurrentWeather } from "@/types/environment";

interface WeatherSummaryCardProps {
  weather: CurrentWeather;
  observedAt?: string;
}

export function WeatherSummaryCard({ weather }: WeatherSummaryCardProps) {
  return (
    <div className="rounded-2xl glass-panel p-6 border border-white/10 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">Meteorological Context</h3>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-subtle border border-white/5 text-foreground-secondary">
            {weather.conditionDescription}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3 rounded-xl bg-surface-subtle border border-white/5 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-400/10 text-orange-400">
              <Thermometer className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-foreground-muted font-mono uppercase">Temperature</div>
              <div className="text-base font-bold text-foreground tabular-nums">
                {weather.temperatureC}°C
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-white/5 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-400/10 text-sky-400">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-foreground-muted font-mono uppercase">Humidity</div>
              <div className="text-base font-bold text-foreground tabular-nums">
                {weather.relativeHumidity}%
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-white/5 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-teal-400/10 text-teal-400">
              <Wind className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-foreground-muted font-mono uppercase">Wind Speed</div>
              <div className="text-base font-bold text-foreground tabular-nums">
                {weather.windSpeedKmh} km/h
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-white/5 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-400/10 text-purple-400">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-foreground-muted font-mono uppercase">Direction</div>
              <div className="text-base font-bold text-foreground tabular-nums">
                {weather.windDirectionDeg}°
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/5 text-xs text-foreground-secondary leading-relaxed">
        {weather.windSpeedKmh > 14
          ? "Moderate breezes assist in horizontal ventilation and particulate dispersal."
          : "Light stagnant winds may lead to ground-level pollutant accumulation."}
      </div>
    </div>
  );
}

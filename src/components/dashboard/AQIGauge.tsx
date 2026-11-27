"use client";

import React from "react";
import { AQIStandard, AQICategory } from "@/types/environment";
import { getAQIDetail } from "@/services/environment/aqi-standards";

interface AQIGaugeProps {
  aqi: number;
  standard: AQIStandard;
  dominantPollutant?: string;
  pm2_5Value?: number | null;
  pm10Value?: number | null;
  observedAt?: string;
}

export function AQIGauge({
  aqi,
  standard,
  dominantPollutant = "PM2.5",
  pm2_5Value,
  pm10Value,
  observedAt,
}: AQIGaugeProps) {
  const detail = getAQIDetail(aqi, standard);

  // SVG Semi-Circle Gauge Math
  // Radius = 100, Center = 120, 120
  // Arc angle from 180 deg to 0 deg
  const maxScale = standard === "US" ? 500 : 100;
  const clamped = Math.max(0, Math.min(maxScale, aqi));
  const fraction = clamped / maxScale;
  const angle = Math.PI * (1 - fraction); // 0 at max, PI at min

  const radius = 95;
  const cx = 120;
  const cy = 115;
  const needleX = cx + radius * Math.cos(angle);
  const needleY = cy - radius * Math.sin(angle);

  return (
    <div className="relative rounded-2xl glass-panel p-6 flex flex-col justify-between overflow-hidden border border-white/10 group">
      {/* Background glow tinted by AQI category color */}
      <div
        className="absolute -top-20 -right-20 w-56 h-56 rounded-full blur-3xl opacity-20 pointer-events-none transition-all duration-700"
        style={{ backgroundColor: detail.colorHex }}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-mono text-foreground-secondary">
            Air Quality Index
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-foreground-muted">
            {standard} Standard
          </span>
        </div>
        {observedAt && (
          <span className="text-[11px] font-mono text-foreground-muted">
            {new Date(observedAt).toLocaleTimeString("en-IN", {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            })}
          </span>
        )}
      </div>

      {/* Gauge & Number Area */}
      <div className="flex flex-col items-center justify-center my-2">
        <div className="relative w-64 h-36 flex items-end justify-center">
          <svg className="w-64 h-36 overflow-visible" viewBox="0 0 240 130">
            <defs>
              <linearGradient id="aqiGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#83C9A3" />
                <stop offset="25%" stopColor="#D9B879" />
                <stop offset="50%" stopColor="#E29B63" />
                <stop offset="75%" stopColor="#D98282" />
                <stop offset="100%" stopColor="#884C62" />
              </linearGradient>
            </defs>

            {/* Background Track Arc */}
            <path
              d="M 25 115 A 95 95 0 0 1 215 115"
              fill="none"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="16"
              strokeLinecap="round"
            />

            {/* Scale-Accurate Colored Gradient Arc */}
            <path
              d="M 25 115 A 95 95 0 0 1 215 115"
              fill="none"
              stroke="url(#aqiGradient)"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray="298"
              strokeDashoffset={298 * (1 - fraction)}
              className="transition-all duration-1000 ease-out"
            />

            {/* Needle Target Marker */}
            <circle
              cx={needleX}
              cy={needleY}
              r="7"
              fill={detail.colorHex}
              stroke="#080A0B"
              strokeWidth="3"
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Central Readout */}
          <div className="absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
            <span
              className="text-5xl font-black tracking-tight tabular-nums"
              style={{ color: detail.colorHex }}
            >
              {aqi}
            </span>
            <span
              className="text-sm font-semibold mt-0.5 px-3 py-0.5 rounded-full border transition-colors"
              style={{
                color: detail.colorHex,
                backgroundColor: detail.bgHex,
                borderColor: `${detail.colorHex}30`,
              }}
            >
              {detail.category}
            </span>
          </div>
        </div>
      </div>

      {/* Pollutant Sub-details */}
      <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-xl bg-surface-subtle border border-white/5">
          <div className="text-[10px] text-foreground-muted uppercase font-mono">Dominant</div>
          <div className="text-xs font-semibold text-foreground truncate mt-0.5">
            {dominantPollutant}
          </div>
        </div>
        <div className="p-2 rounded-xl bg-surface-subtle border border-white/5">
          <div className="text-[10px] text-foreground-muted uppercase font-mono">PM2.5</div>
          <div className="text-xs font-semibold text-foreground mt-0.5 tabular-nums">
            {pm2_5Value !== null && pm2_5Value !== undefined ? `${pm2_5Value} µg/m³` : "N/A"}
          </div>
        </div>
        <div className="p-2 rounded-xl bg-surface-subtle border border-white/5">
          <div className="text-[10px] text-foreground-muted uppercase font-mono">PM10</div>
          <div className="text-xs font-semibold text-foreground mt-0.5 tabular-nums">
            {pm10Value !== null && pm10Value !== undefined ? `${pm10Value} µg/m³` : "N/A"}
          </div>
        </div>
      </div>

      {/* Health Guidance Footer */}
      <p className="mt-3 text-xs text-foreground-secondary text-center leading-relaxed">
        {detail.healthGuidance}
      </p>
    </div>
  );
}

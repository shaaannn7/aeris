"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapPin, Wind, Droplets, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { EnvironmentalSnapshot, AQIStandard } from "@/types/environment";
import {
  getAQIDetail,
  getAQIStandardConfig,
  getStandardSpectrumPercent,
} from "@/services/environment/aqi-standards";
import { AERIS_DURATION, AERIS_EASE } from "@/lib/ui/motion-tokens";

interface AQIHeroEditorialProps {
  snapshot: EnvironmentalSnapshot;
  locationName: string;
  countryName: string;
  standard: AQIStandard;
}

function formatUpdatedAgo(observedAt: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(observedAt).getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins <= 1) return "Updated just now";
  return `Updated ${mins} min ago`;
}

export function AQIHeroEditorial({
  snapshot,
  locationName,
  countryName,
  standard,
}: AQIHeroEditorialProps) {
  const roundedAqi = Math.round(snapshot.aqi);
  const detail = getAQIDetail(roundedAqi, standard);
  const stdConfig = getAQIStandardConfig(standard);
  const [displayAqi, setDisplayAqi] = useState(roundedAqi);
  const displayAqiRef = useRef(roundedAqi);

  useEffect(() => {
    const startVal = displayAqiRef.current;
    const endVal = roundedAqi;
    if (startVal === endVal) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      displayAqiRef.current = endVal;
      setDisplayAqi(endVal);
      return;
    }

    const durationMs = 450;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      displayAqiRef.current = nextVal;
      setDisplayAqi(nextVal);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [roundedAqi]);

  const maxScale = stdConfig.maxScale;
  const clamped = Math.min(Math.max(displayAqi, 0), maxScale);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 270 / 360;
  const arcLength = circumference * arcFraction;
  const progressRatio = clamped / maxScale;
  const filledLength = arcLength * progressRatio;

  const sweepRadians = 1.5 * Math.PI * progressRatio;
  const dotX = 70 + radius * Math.cos(sweepRadians);
  const dotY = 70 + radius * Math.sin(sweepRadians);

  const pm25Val = snapshot.pollutants.pm2_5.value ?? 0;
  const pm10Val = snapshot.pollutants.pm10.value ?? 0;
  const ozoneVal = snapshot.pollutants.ozone.value ?? 0;

  const spectrumPos = getStandardSpectrumPercent(roundedAqi, standard);
  const pm25Ratio = pm25Val / 15;
  const pm10Ratio = pm10Val / 45;

  const dominantMeta = (() => {
    if (snapshot.dominantPollutant.includes("O3") || snapshot.dominantPollutant.includes("Ozone")) {
      return {
        concentration: `${ozoneVal.toFixed(1)} µg/m³`,
        title: "Ground-level ozone",
        detail: "Peaks under midday sunlight (evaluated on CPCB 8-hour rolling average).",
      };
    }
    if (snapshot.dominantPollutant.includes("PM10")) {
      return {
        concentration: `${pm10Val.toFixed(1)} µg/m³`,
        title: "Coarse road & windblown dust",
        detail: "Irritates upper airways; dampen dust when sweeping and wear a mask outdoors.",
      };
    }
    return {
      concentration: `${pm25Val.toFixed(1)} µg/m³`,
      title: "Fine soot & combustion dust",
      detail: "Travels deep into lungs. Use a sealed N95 mask outdoors and avoid smoky streets.",
    };
  })();

  const breezeFeeling =
    snapshot.weather.windSpeedKmh >= 15
      ? "Fresh breeze clearing air"
      : snapshot.weather.windSpeedKmh >= 7
        ? "Gentle breeze dispersing"
        : "Low wind trapping smog";

  return (
    <section
      aria-label="Current air quality overview"
      className="atmosphere-card rounded-3xl p-5 md:p-8 flex flex-col justify-between gap-4 md:gap-6 relative overflow-hidden"
    >
      {/* Dynamic Breathing Atmospheric Mood Glow */}
      <div
        className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full blur-3xl aurora-drift transition-colors duration-700"
        style={{ backgroundColor: detail.colorHex }}
        aria-hidden="true"
      />

      {/* Mobile Compact Single Meta Line (< 768px only; zero dangling trailing dot on wrap) */}
      <div className="relative flex md:hidden items-center gap-x-2 gap-y-1 text-[11px] text-foreground-secondary leading-snug flex-wrap">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <MapPin className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
          <span className="font-medium text-foreground">
            {locationName} · {countryName}
          </span>
        </span>
        <span className="whitespace-nowrap">· {stdConfig.displayName}</span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: detail.colorHex }}
            aria-hidden="true"
          />
          <span>
            {snapshot.isDemo ? "Sample" : `Live ${snapshot.provider}`} ·{" "}
            {formatUpdatedAgo(snapshot.observedAt)}
          </span>
        </span>
      </div>

      {/* Tablet & Desktop Multi-Badge Header (>= 768px unchanged) */}
      <div className="relative hidden md:flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-foreground-secondary">
          <MapPin className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
          <span className="font-medium text-foreground">{locationName}</span>
          <span className="text-foreground-muted">• {countryName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-foreground">
            {stdConfig.displayName}
          </span>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs text-foreground-secondary">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: detail.colorHex }}
              aria-hidden="true"
            />
            <span>
              {snapshot.isDemo ? "Sample data" : `Live ${snapshot.provider}`} •{" "}
              {formatUpdatedAgo(snapshot.observedAt)}
            </span>
          </span>
        </div>
      </div>

      {/* Main Sky Reading + Dial Gauge */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-3 min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${locationName}-${standard}-${detail.category}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: AERIS_DURATION.fast, ease: AERIS_EASE.smooth }}
              className="flex flex-wrap items-baseline gap-4"
            >
              <span
                className="text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums leading-none"
                style={{ color: detail.colorHex }}
              >
                {displayAqi}
              </span>
              <div className="space-y-1">
                <span
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    color: detail.colorHex,
                    backgroundColor: detail.bgHex,
                    borderColor: `${detail.colorHex}55`,
                  }}
                >
                  {detail.label}
                </span>
                <p className="hidden md:block text-xs text-foreground-secondary tabular-nums">
                  {Math.round(snapshot.weather.temperatureC)}°C •{" "}
                  {snapshot.weather.conditionDescription}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          <p className="text-sm sm:text-base text-foreground-secondary leading-relaxed max-w-lg">
            {detail.description}
          </p>
        </div>

        {/* 270-Degree Consumer Dial (+ Side-by-Side Explanation on Mobile so no empty half remains) */}
        <div className="relative flex items-center gap-4 sm:block shrink-0 w-full sm:w-auto">
          <div className="relative shrink-0 flex items-center justify-center">
            <svg
              className="w-32 h-32 sm:w-36 sm:h-36 -rotate-[225deg]"
              viewBox="0 0 140 140"
              aria-hidden="true"
            >
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="8"
                strokeDasharray={`${arcLength} ${circumference}`}
                strokeLinecap="round"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={detail.colorHex}
                strokeWidth="8"
                strokeDasharray={`${filledLength} ${circumference}`}
                strokeLinecap="round"
              />
              <circle
                cx={dotX}
                cy={dotY}
                r="5"
                fill="#F4F7F5"
                stroke={detail.colorHex}
                strokeWidth="2.5"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pt-1">
              <span className="text-[11px] text-foreground-muted">Main Factor</span>
              <span className="text-sm font-semibold text-foreground mt-0.5">
                {snapshot.dominantPollutant}
              </span>
              <span className="text-xs text-foreground-secondary tabular-nums mt-0.5">
                {dominantMeta.concentration}
              </span>
            </div>
          </div>

          <div className="sm:hidden flex-1 min-w-0 space-y-1">
            <div className="text-xs font-semibold text-foreground leading-snug">
              {dominantMeta.title}
            </div>
            <p className="text-xs text-foreground-secondary leading-relaxed">
              {dominantMeta.detail}
            </p>
          </div>
        </div>
      </div>

      {/* Centralized Standard-Aware 6-Band Scale Bar */}
      <div className="relative space-y-2">
        <div className="relative h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-white/[0.04]">
          {stdConfig.bands.map((band, idx) => (
            <div
              key={band.id}
              title={`${band.label} (${band.rangeLabel})`}
              className={`h-full flex-1 ${
                idx === 0
                  ? "rounded-l-full"
                  : idx === stdConfig.bands.length - 1
                    ? "rounded-r-full"
                    : ""
              }`}
              style={{ backgroundColor: `${band.colorHex}cc` }}
            />
          ))}
          <div
            role="img"
            aria-label={`Current AQI marker at ${roundedAqi}`}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-background shadow-md transition-[left] duration-500"
            style={{ left: `${spectrumPos}%` }}
          />
        </div>
        {/* Mobile (<640px): show only active band full label aligned under marker without truncation */}
        {(() => {
          const activeBand =
            stdConfig.bands.find((b) => detail.category === b.label) ||
            stdConfig.bands[stdConfig.bands.length - 1];
          return (
            <div className="relative h-5 sm:hidden text-[11px] tabular-nums">
              <span
                className="absolute top-0 -translate-x-1/2 whitespace-nowrap font-semibold"
                style={{
                  left: `${Math.min(74, Math.max(26, spectrumPos))}%`,
                  color: activeBand.colorHex,
                }}
              >
                {activeBand.shortLabel} ({activeBand.rangeLabel})
              </span>
            </div>
          );
        })()}
        <div className="hidden sm:grid grid-cols-6 text-[11px] text-foreground-muted text-center gap-1 tabular-nums">
          {stdConfig.bands.map((band) => {
            const isCurrentBand = detail.category === band.label;
            return (
              <span
                key={band.id}
                className={`truncate ${isCurrentBand ? "text-foreground font-semibold" : ""}`}
                title={`${band.label}: ${band.rangeLabel}`}
              >
                {band.shortLabel}
              </span>
            );
          })}
        </div>
      </div>

      {/* Four Clean Metric Wells */}
      <div className="relative grid grid-cols-2 xl:grid-cols-4 gap-3 pt-1">
        <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5 min-w-0">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Sun className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>PM2.5</span>
            </div>
            <div className="text-[11px] text-foreground-muted leading-tight">Fine particles</div>
          </div>
          <div className="text-base sm:text-lg font-semibold text-foreground tabular-nums">
            {pm25Val.toFixed(1)}{" "}
            <span className="text-xs font-normal text-foreground-muted">µg/m³</span>
          </div>
          <span className="text-[11px] text-foreground-secondary block leading-snug">
            {pm25Ratio <= 1 ? "Within WHO target" : `${pm25Ratio.toFixed(1)}× WHO target`}
          </span>
        </div>

        <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5 min-w-0">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Wind className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>PM10</span>
            </div>
            <div className="text-[11px] text-foreground-muted leading-tight">Coarse dust</div>
          </div>
          <div className="text-base sm:text-lg font-semibold text-foreground tabular-nums">
            {pm10Val.toFixed(1)}{" "}
            <span className="text-xs font-normal text-foreground-muted">µg/m³</span>
          </div>
          <span className="text-[11px] text-foreground-secondary block leading-snug">
            {pm10Ratio <= 1 ? "Within WHO target" : `${pm10Ratio.toFixed(1)}× WHO target`}
          </span>
        </div>

        <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5 min-w-0">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Droplets className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>Wind</span>
            </div>
            <div className="text-[11px] text-foreground-muted leading-tight">Airflow speed</div>
          </div>
          <div className="text-base sm:text-lg font-semibold text-foreground tabular-nums">
            {snapshot.weather.windSpeedKmh}{" "}
            <span className="text-xs font-normal text-foreground-muted">km/h</span>
          </div>
          <span className="text-[11px] text-foreground-secondary block leading-snug">
            {breezeFeeling}
          </span>
        </div>

        <div className="atmosphere-well rounded-2xl p-3.5 space-y-1.5 min-w-0">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Wind className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>Ozone</span>
            </div>
            <div className="text-[11px] text-foreground-muted leading-tight">Ground-level gas</div>
          </div>
          <div className="text-base sm:text-lg font-semibold text-foreground tabular-nums">
            {ozoneVal.toFixed(0)}{" "}
            <span className="text-xs font-normal text-foreground-muted">µg/m³</span>
          </div>
          <span className="text-[11px] text-foreground-secondary block leading-snug">
            {ozoneVal > 100 ? "Peaking in sunlight" : "Calm afternoon levels"}
          </span>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, MapPin, SunMedium, Wind, Droplets, Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { EnvironmentalSnapshot, LocationInfo } from "@/types/environment";
import { INDIAN_CITY_PRESETS } from "@/lib/store/aeris-store";
import {
  getAQIDetail,
  getAQIStandardConfig,
  getStandardSpectrumPercent,
} from "@/services/environment/aqi-standards";
import { getVentilationAdvice, toCpcbEquivalentAqi } from "@/services/environment/cpcb-aqi";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { MotionTabPill } from "@/components/ui/MotionPrimitives";
import { SpatialCard3D, SpatialLayer } from "@/components/ui/Spatial3D";
import { AERIS_DURATION, AERIS_EASE } from "@/lib/ui/motion-tokens";

const LandingTrendChart = dynamic(
  () => import("./LandingTrendChart").then((m) => m.LandingTrendChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-32 w-full rounded-xl bg-white/[0.03] animate-pulse" aria-hidden="true" />
    ),
  }
);

const HERO_CITIES: LocationInfo[] = INDIAN_CITY_PRESETS.slice(0, 4); // New Delhi default first
const SSR_SAFE_DEMO_DATE = new Date("2026-11-26T09:00:00+05:30");

function formatUpdatedAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return mins <= 1 ? "updated just now" : `updated ${mins} min ago`;
}

export function HeroInteractiveCard() {
  const [selectedCityName, setSelectedCityName] = useState<string>(HERO_CITIES[0].name);
  const selectedCity = useMemo(
    () => HERO_CITIES.find((c) => c.name === selectedCityName) || HERO_CITIES[0],
    [selectedCityName]
  );

  // Deterministic initial winter smog snapshot so static SSR and client hydration always match byte-for-byte
  const [snapshotsByCity, setSnapshotsByCity] = useState<Record<string, EnvironmentalSnapshot>>(
    () => {
      const initial: Record<string, EnvironmentalSnapshot> = {};
      HERO_CITIES.forEach((city) => {
        initial[city.name] = generateRealisticDemoSnapshot(city, "CPCB", SSR_SAFE_DEMO_DATE);
      });
      return initial;
    }
  );
  const [isLoadingCity, setIsLoadingCity] = useState<boolean>(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    let cancelled = false;
    const fetchLiveCity = async () => {
      setIsLoadingCity(true);
      try {
        const params = new URLSearchParams({
          lat: String(selectedCity.latitude),
          lon: String(selectedCity.longitude),
          standard: "CPCB",
          cityName: selectedCity.name,
        });
        const res = await fetch(`/api/v1/environment?${params.toString()}`);
        if (!res.ok) return;
        const data: EnvironmentalSnapshot = await res.json();
        if (!cancelled && data && typeof data.aqi === "number") {
          setSnapshotsByCity((prev) => ({
            ...prev,
            [selectedCity.name]: data,
          }));
        }
      } catch {
        // Retain winter smog sample fallback gracefully
      } finally {
        if (!cancelled) setIsLoadingCity(false);
      }
    };
    fetchLiveCity();
    return () => {
      cancelled = true;
    };
  }, [selectedCity]);

  const snapshot =
    snapshotsByCity[selectedCity.name] ||
    generateRealisticDemoSnapshot(selectedCity, "CPCB", SSR_SAFE_DEMO_DATE);
  const roundedAqi = Math.round(snapshot.aqi);
  const detail = getAQIDetail(roundedAqi, "CPCB");
  const stdConfig = getAQIStandardConfig("CPCB");
  const spectrumPct = getStandardSpectrumPercent(roundedAqi, "CPCB");
  const bestWindow = useMemo(() => getBestWindow(snapshot), [snapshot]);
  const cpcbEquiv = toCpcbEquivalentAqi(roundedAqi, "CPCB", snapshot.pollutants.cpcb_aqi);
  const ventAdvice = getVentilationAdvice(cpcbEquiv);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % HERO_CITIES.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + HERO_CITIES.length) % HERO_CITIES.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = HERO_CITIES.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const targetCity = HERO_CITIES[nextIndex];
      setSelectedCityName(targetCity.name);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div id="live-preview" className="scroll-mt-20 lg:col-span-6 relative">
      {/* Subtle 3D orbital dispersion geometry behind the card */}
      <div
        aria-hidden="true"
        className="hidden sm:flex pointer-events-none absolute -inset-5 items-center justify-center overflow-visible"
        style={{ perspective: "1000px" }}
      >
        <div className="orbital-spin-3d w-[92%] h-[92%] rounded-full border border-dashed border-accent/20" />
      </div>

      <SpatialCard3D
        restRotateX={0}
        restRotateY={0}
        maxTilt={4.5}
        perspective={1350}
        glareColor={`${detail.colorHex}26`}
      >
        <div className="relative">
          <div className="spatial-slab-edge hidden sm:block" aria-hidden="true" />

          <div className="atmosphere-card rounded-3xl p-5 sm:p-6 relative overflow-visible space-y-5">
            {/* Ambient reactive glow */}
            <div
              className="pointer-events-none absolute -top-14 -right-10 w-60 h-60 rounded-full blur-3xl aurora-drift transition-colors duration-500"
              style={{ backgroundColor: detail.colorHex }}
              aria-hidden="true"
            />

            {/* Keyboard-navigable ARIA City Tabs + Standard & Temperature Chips */}
            <SpatialLayer
              depth={14}
              className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div
                role="tablist"
                aria-label="Preview Indian cities"
                className="lg-glass-dock grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-2xl sm:rounded-full"
              >
                {HERO_CITIES.map((item, idx) => {
                  const isSelected = item.name === selectedCity.name;
                  return (
                    <button
                      key={item.name}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      id={`hero-city-tab-${item.name.toLowerCase().replace(/\s+/g, "-")}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-controls="hero-city-tabpanel"
                      tabIndex={isSelected ? 0 : -1}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      onClick={() => setSelectedCityName(item.name)}
                      className={`lg-segment relative min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl sm:rounded-full text-xs font-medium text-center whitespace-nowrap ${
                        isSelected ? "text-white font-semibold" : ""
                      }`}
                    >
                      {isSelected && (
                        <MotionTabPill
                          layoutId="landing-city-pill"
                          className="rounded-xl sm:rounded-full"
                        />
                      )}
                      <span className="relative z-10">{item.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-foreground">
                  <SunMedium className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span className="tabular-nums">
                    {Math.round(snapshot.weather.temperatureC)}°C
                  </span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-[11px] font-medium text-foreground-secondary">
                  Indian AQI (CPCB)
                </span>
              </div>
            </SpatialLayer>

            {/* Primary City TabPanel */}
            <div
              id="hero-city-tabpanel"
              role="tabpanel"
              aria-labelledby={`hero-city-tab-${selectedCity.name.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${selectedCity.name}-${snapshot.aqi}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: AERIS_DURATION.fast, ease: AERIS_EASE.smooth }}
                  className="space-y-4"
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {/* City Name, Hero AQI + Badge & Synced Best Window Pill */}
                  <div
                    className="flex flex-wrap items-end justify-between gap-4"
                    style={{ transformStyle: "preserve-3d" }}
                  >
                    <SpatialLayer depth={22}>
                      <div className="flex items-center gap-2 text-xs text-foreground-secondary mb-1">
                        <MapPin className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                        <span>
                          {selectedCity.name}, {selectedCity.region}
                        </span>
                        <span className="text-foreground-muted">•</span>
                        <span className="text-foreground-secondary font-medium">
                          {snapshot.isDemo
                            ? "Sample data"
                            : isLoadingCity
                              ? "Updating..."
                              : `Open-Meteo (${formatUpdatedAgo(snapshot.observedAt)})`}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-3">
                        <span
                          className="text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums leading-none"
                          style={{ color: detail.colorHex }}
                        >
                          {roundedAqi}
                        </span>
                        <div className="space-y-1">
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                            style={{
                              color: detail.colorHex,
                              backgroundColor: detail.bgHex,
                              borderColor: `${detail.colorHex}55`,
                            }}
                          >
                            {detail.category}
                          </span>
                          <p className="text-xs text-foreground-secondary">
                            {snapshot.weather.conditionDescription}
                          </p>
                        </div>
                      </div>
                    </SpatialLayer>

                    <SpatialLayer
                      depth={30}
                      className="atmosphere-well rounded-2xl px-4 py-2.5 text-left sm:text-right spatial-pop-shadow border border-white/[0.12]"
                    >
                      <span className="text-[11px] text-foreground-secondary block">
                        Best outdoor window
                      </span>
                      <span className="text-sm font-semibold text-accent tabular-nums">
                        {bestWindow.suggestedWindow}
                      </span>
                    </SpatialLayer>
                  </div>

                  {/* 6-Band India CPCB Scale Bar */}
                  <SpatialLayer depth={14} className="space-y-1.5">
                    <div className="relative h-2 w-full rounded-full overflow-hidden flex gap-0.5 bg-white/[0.04]">
                      {stdConfig.bands.map((band, idx) => (
                        <div
                          key={band.id}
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
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-background shadow-md transition-[left] duration-300"
                        style={{ left: `${spectrumPct}%` }}
                      />
                    </div>
                    {(() => {
                      const activeBand =
                        stdConfig.bands.find((b) => detail.category === b.label) ||
                        stdConfig.bands[stdConfig.bands.length - 1];
                      return (
                        <div className="relative h-4 sm:hidden text-[11px] tabular-nums">
                          <span
                            className="absolute top-0 -translate-x-1/2 whitespace-nowrap font-semibold"
                            style={{
                              left: `${Math.min(74, Math.max(26, spectrumPct))}%`,
                              color: activeBand.colorHex,
                            }}
                          >
                            {activeBand.shortLabel} ({activeBand.rangeLabel})
                          </span>
                        </div>
                      );
                    })()}
                    <div className="hidden sm:grid grid-cols-6 text-[10px] text-foreground-muted text-center gap-0.5 tabular-nums">
                      {stdConfig.bands.map((b) => (
                        <span
                          key={b.id}
                          className={`truncate ${
                            detail.category === b.label ? "text-foreground font-semibold" : ""
                          }`}
                        >
                          {b.shortLabel}
                        </span>
                      ))}
                    </div>
                  </SpatialLayer>

                  {/* 12-Hour Interactive Chart with Shaded Best Window */}
                  <SpatialLayer
                    depth={18}
                    className="atmosphere-well rounded-2xl p-3.5 space-y-2 border border-white/[0.1]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground-secondary">
                        Next 12 hours outlook
                      </span>
                      <span className="text-foreground-muted">
                        Shaded green = {bestWindow.suggestedWindow}
                      </span>
                    </div>

                    <LandingTrendChart
                      hourlyForecast={snapshot.hourlyForecast}
                      standard="CPCB"
                      bestStartIndex={bestWindow.bestStartIndex}
                      bestEndIndex={bestWindow.bestEndIndex}
                    />
                  </SpatialLayer>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Metrics & Action Contained Inside Glass Panel */}
            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="atmosphere-well rounded-2xl px-3.5 py-2.5 flex items-center justify-between sm:block">
                  <span className="text-foreground-muted flex items-center gap-1.5 text-[11px]">
                    <Droplets className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>PM2.5 Fine Dust</span>
                  </span>
                  <span className="font-semibold text-foreground tabular-nums block sm:mt-0.5">
                    {(snapshot.pollutants.pm2_5.value ?? 0).toFixed(1)} µg/m³
                  </span>
                </div>

                <div className="atmosphere-well rounded-2xl px-3.5 py-2.5 flex items-center justify-between sm:block">
                  <span className="text-foreground-muted flex items-center gap-1.5 text-[11px]">
                    <Wind className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>Breeze</span>
                  </span>
                  <span className="font-semibold text-foreground tabular-nums block sm:mt-0.5">
                    {snapshot.weather.windSpeedKmh} km/h
                  </span>
                </div>

                <div className="atmosphere-well rounded-2xl px-3.5 py-2.5 sm:col-span-1">
                  <span className="text-foreground-muted flex items-center gap-1.5 text-[11px]">
                    <Home className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>Home air care</span>
                  </span>
                  <span className="font-medium text-accent block sm:mt-0.5 leading-snug">
                    {ventAdvice.shortAdvice}
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  href="/dashboard"
                  {...liquidPointerProps}
                  className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full text-xs font-semibold text-accent"
                >
                  <span>Inspect detailed breakdown</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </SpatialCard3D>
    </div>
  );
}

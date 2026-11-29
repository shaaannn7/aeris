"use client";

import React, { useState } from "react";
import { RefreshCw, Wind, Info, Sparkles, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { useAerisStore } from "@/lib/store/aeris-store";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { MotionTabPill, RevealCard } from "@/components/ui/MotionPrimitives";
import { AERIS_DURATION, AERIS_EASE } from "@/lib/ui/motion-tokens";
import { AQIHeroEditorial } from "@/components/dashboard/AQIHeroEditorial";
import { HourlyTrendChart } from "@/components/dashboard/HourlyTrendChart";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

export default function AirQualityPage() {
  const { location, aqiStandard, snapshot, isLoadingEnvironment, refreshEnvironmentalData } =
    useAerisStore();
  const [pollutantFilter, setPollutantFilter] = useState<"All" | "Exceeding" | "Safe">("All");

  if (isLoadingEnvironment && !snapshot) {
    return <DashboardSkeleton />;
  }

  if (!snapshot) return null;

  const pollutants = [
    {
      key: "pm25",
      name: "Fine Particles (PM2.5)",
      short: "PM2.5",
      value: snapshot.pollutants.pm2_5.value,
      unit: "µg/m³",
      whoLimit: 15,
      source: "Vehicle exhaust, cooking smoke & urban haze",
    },
    {
      key: "pm10",
      name: "Coarse Dust (PM10)",
      short: "PM10",
      value: snapshot.pollutants.pm10.value,
      unit: "µg/m³",
      whoLimit: 45,
      source: "Road dust, construction & dry wind",
    },
    {
      key: "o3",
      name: "Ground-Level Ozone (O3)",
      short: "O3",
      value: snapshot.pollutants.ozone.value,
      unit: "µg/m³",
      whoLimit: 100,
      source: "Sunlight reacting with warm afternoon air",
    },
    {
      key: "no2",
      name: "Nitrogen Dioxide (NO2)",
      short: "NO2",
      value: snapshot.pollutants.nitrogen_dioxide.value,
      unit: "µg/m³",
      whoLimit: 25,
      source: "Busy roads & nearby traffic intersections",
    },
    {
      key: "so2",
      name: "Sulphur Dioxide (SO2)",
      short: "SO2",
      value: snapshot.pollutants.sulphur_dioxide.value,
      unit: "µg/m³",
      whoLimit: 40,
      source: "Regional power generation & shipping fuel",
    },
    {
      key: "co",
      name: "Carbon Monoxide (CO)",
      short: "CO",
      value: snapshot.pollutants.carbon_monoxide.value,
      unit: "µg/m³",
      whoLimit: 4000,
      source: "Incomplete engine & fuel combustion",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">Detailed Breakdown</span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            What&apos;s in the air in{" "}
            <span className="font-serif italic font-normal tracking-normal pl-1 text-accent">
              {location.name}
            </span>
          </h1>
        </div>

        <button
          type="button"
          {...liquidPointerProps}
          onClick={() => refreshEnvironmentalData(true)}
          disabled={isLoadingEnvironment}
          className="lg-btn lg-btn-glass inline-flex items-center gap-2 px-4 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-medium self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-accent ${isLoadingEnvironment ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{isLoadingEnvironment ? "Refreshing..." : "Refresh readings"}</span>
        </button>
      </div>

      <AQIHeroEditorial
        snapshot={snapshot}
        locationName={location.name}
        countryName={location.country}
        standard={aqiStandard}
      />

      {/* Consumer Pollutant Breakdown Cards */}
      {(() => {
        const exceedingCount = pollutants.filter((p) => (p.value ?? 0) > p.whoLimit).length;
        const safeCount = pollutants.length - exceedingCount;
        const filteredPollutants = pollutants.filter((p) => {
          const isOver = (p.value ?? 0) > p.whoLimit;
          if (pollutantFilter === "Exceeding") return isOver;
          if (pollutantFilter === "Safe") return !isOver;
          return true;
        });

        return (
          <section aria-label="Individual air components" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Individual Pollutants</h2>
                <p className="text-xs text-foreground-muted">
                  Compared against World Health Organization (WHO) 24-hour guideline markers
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Filter pollutants by WHO guideline"
                  className="lg-glass-dock inline-flex items-center gap-1 p-1 rounded-full"
                >
                  {(
                    [
                      { key: "All", label: `All (${pollutants.length})` },
                      { key: "Exceeding", label: `Above WHO (${exceedingCount})` },
                      { key: "Safe", label: `Within WHO (${safeCount})` },
                    ] as const
                  ).map((tab) => {
                    const active = pollutantFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPollutantFilter(tab.key)}
                        className={`lg-segment relative px-3 min-h-[32px] rounded-full text-[11px] font-medium whitespace-nowrap ${
                          active ? "text-[#a9f5d0] font-semibold" : ""
                        }`}
                      >
                        {active && (
                          <MotionTabPill
                            layoutId="pollutant-filter-pill"
                            variant="mint"
                            className="rounded-full"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.07] text-xs text-foreground-secondary">
                  <Info className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>{aqiStandard} Index</span>
                </span>
              </div>
            </div>

            {filteredPollutants.length === 0 ? (
              <div className="atmosphere-card rounded-3xl p-8 text-center space-y-2">
                <p className="text-sm font-medium text-foreground">
                  No pollutants match &ldquo;{pollutantFilter}&rdquo; right now.
                </p>
                <p className="text-xs text-foreground-secondary">
                  Switch back to &ldquo;All&rdquo; to inspect every reading in {location.name}.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPollutants.map((p, idx) => {
                  const val = p.value ?? 0;
                  const ratio = val / p.whoLimit;
                  const fillRatio = Math.min(1, Math.max(0.06, ratio * 0.45));
                  const isOver = ratio > 1;
                  return (
                    <RevealCard key={p.key} delay={Math.min(idx * 0.05, 0.2)}>
                      <div className="atmosphere-card atmosphere-interactive rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-foreground">{p.name}</h3>
                            <p className="text-xs text-foreground-muted mt-0.5">{p.source}</p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 border ${
                              isOver
                                ? "bg-aeris-warning/15 text-aeris-warning border-aeris-warning/30"
                                : "bg-accent/15 text-accent border-accent/30"
                            }`}
                          >
                            {isOver ? `${ratio.toFixed(1)}× target` : "Within target"}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-semibold text-foreground tabular-nums">
                              {val.toFixed(1)}{" "}
                              <span className="text-xs font-normal text-foreground-muted">
                                {p.unit}
                              </span>
                            </span>
                            <span className="text-xs text-foreground-muted tabular-nums">
                              WHO: &lt; {p.whoLimit}
                            </span>
                          </div>

                          <div
                            title={`WHO 24h target: ${p.whoLimit} ${p.unit} (vertical tick)`}
                            className="relative h-2.5 w-full rounded-full bg-white/[0.06] overflow-hidden"
                          >
                            <motion.div
                              initial={{ transform: "scaleX(0)" }}
                              whileInView={{ transform: `scaleX(${fillRatio})` }}
                              viewport={{ once: true }}
                              transition={{
                                duration: AERIS_DURATION.editorial,
                                delay: 0.1 + idx * 0.04,
                                ease: AERIS_EASE.smooth,
                              }}
                              style={{ transformOrigin: "left" }}
                              className={`h-full w-full rounded-full ${
                                ratio > 2
                                  ? "bg-aeris-danger"
                                  : isOver
                                    ? "bg-aeris-warning"
                                    : "bg-accent"
                              }`}
                            />
                            {/* WHO 1× guideline hairline marker */}
                            <span
                              aria-hidden="true"
                              className="absolute top-0 bottom-0 left-[45%] w-0.5 bg-white/45 pointer-events-none"
                            />
                          </div>
                        </div>
                      </div>
                    </RevealCard>
                  );
                })}
              </div>
            )}
          </section>
        );
      })()}

      {/* Atmospheric Dust & Sky Clarity (when available from Open-Meteo) */}
      {(snapshot.pollutants.dust !== undefined && snapshot.pollutants.dust !== null) ||
      (snapshot.pollutants.aerosol_optical_depth !== undefined &&
        snapshot.pollutants.aerosol_optical_depth !== null) ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {snapshot.pollutants.dust !== undefined && snapshot.pollutants.dust !== null && (
            <div className="atmosphere-card rounded-3xl p-6 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium text-accent">
                  <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mineral &amp; Desert Dust</span>
                </div>
                <p className="text-xs text-foreground-secondary">
                  Coarse windborne dust drifting above ground level.
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-2xl font-semibold text-foreground tabular-nums">
                  {snapshot.pollutants.dust.toFixed(1)}
                </span>
                <span className="text-xs text-foreground-muted block">µg/m³</span>
              </div>
            </div>
          )}

          {snapshot.pollutants.aerosol_optical_depth !== undefined &&
            snapshot.pollutants.aerosol_optical_depth !== null && (
              <div className="atmosphere-card rounded-3xl p-6 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-accent">
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sky Haze Index</span>
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    How much sunlight is gently diffused by atmospheric haze today.
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl font-semibold text-foreground tabular-nums">
                    {snapshot.pollutants.aerosol_optical_depth.toFixed(2)}
                  </span>
                  <span className="text-xs text-foreground-muted block">AOD</span>
                </div>
              </div>
            )}
        </div>
      ) : null}

      <HourlyTrendChart hourlyData={snapshot.hourlyForecast} standard={aqiStandard} />

      {/* Friendly Indian CPCB vs US/EU Explanation */}
      <div className="atmosphere-card rounded-3xl p-6 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            Indian AQI (CPCB) vs. US &amp; European Scales
          </h2>
          <p className="text-xs text-foreground-secondary leading-relaxed">
            India&apos;s Central Pollution Control Board (CPCB) National AQI classifies air across 6
            clear bands from 0–500 (Good, Satisfactory, Moderate, Poor, Very Poor, Severe) using the
            worst pollutant sub-index among PM2.5, PM10, NO2, SO2, CO, and O3. AERIS defaults to
            Indian AQI (CPCB) and always grounds its family health guidance in underlying PM2.5
            exposure.
          </p>
        </div>
      </div>
    </div>
  );
}

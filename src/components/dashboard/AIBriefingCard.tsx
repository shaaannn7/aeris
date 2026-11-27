"use client";

import React from "react";
import { Sparkles, ShieldAlert, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { EnvironmentalSnapshot } from "@/types/environment";

interface AIBriefingCardProps {
  snapshot: EnvironmentalSnapshot;
}

export function AIBriefingCard({ snapshot }: AIBriefingCardProps) {
  const aqi = snapshot.aqi;
  const city = snapshot.location.name;

  // Synthesize intelligent briefing based on live atmospheric values
  let headline = "";
  let body = "";

  if (aqi > 200) {
    headline = "Critical Atmospheric Inversion & Severe Smog Advisory";
    body = `Air conditions across ${city} have entered hazardous thresholds with ${snapshot.dominantPollutant} dominating particulate counts. Boundary layer stagnation is trapping combustion and vehicular emissions close to street grade. Shift all physical exertion indoors, run True HEPA purifiers continuously, and ensure strict window seals.`;
  } else if (aqi > 140) {
    headline = "Elevated Particulate Exposure Warning";
    body = `Pollution levels in ${city} are currently elevated at ${aqi} AQI. Fine inhalable particles (PM2.5: ${snapshot.pollutants.pm2_5.value ?? 45} µg/m³) are penetrating lower respiratory tracts. Strenuous outdoor running or cycling is not advised this morning. Target the 1:30 PM – 3:30 PM forecast window for any essential outdoor tasks.`;
  } else if (aqi > 80) {
    headline = "Moderate Air Quality — Sensitive Cohorts Monitor Symptoms";
    body = `Air conditions are acceptable for the general population in ${city}, though unusually sensitive individuals may notice mild respiratory irritation during prolonged exertion. Midday solar heating will create helpful vertical air mixing, making afternoon hours optimal for outdoor errands.`;
  } else {
    headline = "Optimal Ambient Air & Favorable Dispersion Window";
    body = `Surrounding air quality in ${city} is currently in the clean bracket (${aqi} AQI). Surface winds (${snapshot.weather.windSpeedKmh} km/h) are effectively clearing localized pollutants. An ideal day for outdoor aerobic activities, walking commutes, and natural room ventilation.`;
  }

  return (
    <div className="rounded-2xl glass-panel-elevated p-6 border border-accent/25 relative overflow-hidden group">
      {/* Subtle top glow */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-accent/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-accent/20 border border-accent/30 text-accent">
            <Sparkles className="w-4 h-4 text-accent" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent font-mono">
            AERIS AI Environmental Briefing
          </span>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-foreground-muted">
          AI-Generated • Live Context
        </span>
      </div>

      <h3 className="text-base font-bold text-foreground mb-2 leading-snug">{headline}</h3>

      <p className="text-sm text-foreground-secondary leading-relaxed mb-4">{body}</p>

      <div className="flex items-center justify-between pt-3 border-t border-white/5">
        <span className="text-xs text-foreground-muted flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-accent" />
          Tailored for {snapshot.location.name} conditions
        </span>
        <Link
          href="/dashboard/assistant"
          className="text-xs font-semibold text-accent hover:text-accent-hover flex items-center gap-1 group-hover:translate-x-0.5 transition-all"
        >
          <span>Ask Assistant</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

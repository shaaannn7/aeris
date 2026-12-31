"use client";

import React, { useState, useMemo } from "react";
import { Compass, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell } from "recharts";
import { EnvironmentalSnapshot } from "@/types/environment";
import { evaluateOutdoorWindows } from "@/services/environment/outdoor-window-engine";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { motion, AnimatePresence } from "framer-motion";
import { MotionTabPill } from "@/components/ui/MotionPrimitives";
import { AERIS_DURATION, AERIS_EASE } from "@/lib/ui/motion-tokens";

interface OutdoorWindowCardProps {
  snapshot: EnvironmentalSnapshot;
}

const ACTIVITIES = [
  { id: "running", label: "Running" },
  { id: "cycling", label: "Cycling" },
  { id: "walking", label: "Walking" },
  { id: "commuting", label: "Commute" },
  { id: "errands", label: "Errands" },
];

const TIME_RANGES = [
  { id: "any", label: "Anytime" },
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
] as const;

export function OutdoorWindowCard({ snapshot }: OutdoorWindowCardProps) {
  const [selectedActivity, setSelectedActivity] = useState("running");
  const [selectedRange, setSelectedRange] = useState<"any" | "morning" | "afternoon" | "evening">(
    "any"
  );

  const rec = useMemo(
    () => evaluateOutdoorWindows(snapshot, selectedActivity, selectedRange),
    [snapshot, selectedActivity, selectedRange]
  );

  const chartBars = rec.hourlyFitness.slice(0, 12).map((h) => ({
    label: new Date(h.time).toLocaleTimeString("en-IN", { hour: "numeric", hour12: true }),
    score: h.score,
    aqi: h.aqi,
    isOptimal: h.isOptimal,
  }));

  return (
    <section
      aria-label="Best outdoor activity timing"
      className="atmosphere-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent">
              <Compass className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Best Time to Step Outside</h2>
              <p className="text-xs text-foreground-muted">
                Pick your activity to spot fresher hours
              </p>
            </div>
          </div>

          {/* Time Range Selector */}
          <div
            role="group"
            aria-label="Preferred time of day"
            className="lg-glass-dock grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full w-full sm:w-auto"
          >
            {TIME_RANGES.map((r) => {
              const active = selectedRange === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedRange(r.id)}
                  className={`lg-segment relative px-3 min-h-[34px] rounded-xl sm:rounded-full text-[11px] font-medium ${
                    active ? "text-white font-semibold" : ""
                  }`}
                >
                  {active && (
                    <MotionTabPill
                      layoutId="outdoor-range-pill"
                      className="rounded-xl sm:rounded-full"
                    />
                  )}
                  <span className="relative z-10">{r.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Liquid Glass Activity Pills */}
        <div role="group" aria-label="Activity type" className="flex flex-wrap gap-2">
          {ACTIVITIES.map((act) => {
            const active = selectedActivity === act.id;
            return (
              <button
                key={act.id}
                type="button"
                {...liquidPointerProps}
                aria-pressed={active}
                onClick={() => setSelectedActivity(act.id)}
                className={`lg-btn px-4 min-h-[40px] rounded-full text-xs font-medium ${
                  active ? "lg-btn-prominent font-semibold" : "lg-btn-glass"
                }`}
              >
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>

        {/* Highlighted Recommended Window with Smooth Morph Crossfade */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${selectedActivity}-${selectedRange}-${rec.suggestedWindow}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: AERIS_DURATION.fast, ease: AERIS_EASE.smooth }}
            className={`atmosphere-well rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              rec.allWindowsPoor ? "border-aeris-warning/30" : "border-accent/25"
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-foreground-secondary">
                {rec.allWindowsPoor ? (
                  <AlertTriangle
                    className="w-3.5 h-3.5 text-aeris-warning shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                )}
                <span>
                  {rec.allWindowsPoor
                    ? "Least heavy window (indoor training suggested)"
                    : "Cleanest 2-hour window"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-foreground tabular-nums">
                <Clock className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                <span>{rec.suggestedWindow}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-foreground-muted block">Expected AQI</span>
                <span className="text-base font-semibold text-foreground tabular-nums">
                  {rec.forecastAqi}
                </span>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-accent/15 border border-accent/25 text-center">
                <span className="text-[11px] text-accent block">Comfort</span>
                <span className="text-base font-semibold text-accent tabular-nums">
                  {rec.score}/100
                </span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Mini Comfort Bar Chart */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-foreground-muted">
          <span>Hourly comfort score (next 12 hrs)</span>
          <span className="text-accent">Highlighted = Best</span>
        </div>
        <div
          role="img"
          aria-label={`Hourly comfort score forecast: best outdoor window ${rec.suggestedWindow} with ${rec.score} out of 100 comfort and forecast AQI ${rec.forecastAqi}`}
          className="h-24 w-full min-w-0"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartBars} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
              <XAxis
                dataKey="label"
                tick={{ fill: "#98A6A1", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={1}
              />
              <Tooltip
                cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="atmosphere-card rounded-xl px-3 py-2 border border-white/[0.14] text-xs shadow-card">
                      <span className="font-semibold text-foreground block">{item.label}</span>
                      <span className="text-accent tabular-nums">
                        Comfort {item.score}/100 • AQI {item.aqi}
                      </span>
                    </div>
                  );
                }}
              />
              <Bar dataKey="score" radius={[6, 6, 4, 4]}>
                {chartBars.map((entry, idx) => (
                  <Cell
                    key={`bar-${idx}`}
                    fill={entry.isOptimal ? "#84E4B5" : "rgba(255, 255, 255, 0.14)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="sr-only">
          {`Outdoor window forecast: best window ${rec.suggestedWindow} (${rec.score}/100 comfort, AQI ${rec.forecastAqi}). Hourly scores: ${chartBars
            .map((b) => `${b.label} ${b.score}/100 AQI ${b.aqi}`)
            .join(", ")}.`}
        </p>
        <p className="text-xs text-foreground-secondary leading-relaxed">{rec.reasoning}</p>
      </div>
    </section>
  );
}

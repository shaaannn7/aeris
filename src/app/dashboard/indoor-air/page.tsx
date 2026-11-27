"use client";

import React, { useState, useMemo } from "react";
import { Home, Wind, ShieldCheck, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import {
  calculateIndoorGuidance,
  getTailoredIndoorHacks,
} from "@/services/indoor-air/indoor-engine";
import { IndoorHackItem, IndoorRoomAssessment } from "@/types/environment";
import {
  formatStandardName,
  getIndoorRoomState,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { MotionTabPill } from "@/components/ui/MotionPrimitives";
import { motion } from "framer-motion";
import { AERIS_SPRINGS } from "@/lib/ui/motion-tokens";

export default function IndoorAirPage() {
  const { location, snapshot, user, aqiStandard } = useAerisStore();
  const displayAqi = snapshot ? Math.round(snapshot.aqi) : 110;
  const cpcbEquivalentAqi = snapshot
    ? toCpcbEquivalentAqi(displayAqi, aqiStandard, snapshot.pollutants.cpcb_aqi)
    : displayAqi;
  const bestWindowLabel = snapshot ? getBestWindow(snapshot).suggestedWindow : "1:00 PM – 3:00 PM";
  const [hackFilter, setHackFilter] = useState<"All" | IndoorHackItem["category"]>("All");
  const [checkedHacks, setCheckedHacks] = useState<string[]>([]);

  const [assessment, setAssessment] = useState<IndoorRoomAssessment>({
    roomType: "Bedroom",
    roomAreaSqMeters: 20,
    ceilingHeightMeters: 2.9,
    occupancyCount: user.householdSize || 2,
    ventilationType: "Natural (Windows)",
    hasAirPurifier: false,
    cookingFuel: "LPG / Induction",
    roadProximity: "Residential street",
    indoorSmokeSources: false,
  });

  const guidance = useMemo(
    () => calculateIndoorGuidance(assessment, cpcbEquivalentAqi, bestWindowLabel),
    [assessment, cpcbEquivalentAqi, bestWindowLabel]
  );

  const roomState = useMemo(
    () => getIndoorRoomState(cpcbEquivalentAqi, assessment.hasAirPurifier),
    [cpcbEquivalentAqi, assessment.hasAirPurifier]
  );

  const tailoredHacks = useMemo(
    () =>
      getTailoredIndoorHacks(assessment, cpcbEquivalentAqi).filter(
        (h) => hackFilter === "All" || h.category === hackFilter
      ),
    [assessment, cpcbEquivalentAqi, hackFilter]
  );

  const toggleHack = (id: string) => {
    setCheckedHacks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const sqFtApprox = Math.round(assessment.roomAreaSqMeters * 10.764);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">Home Sanctuary</span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Keep your{" "}
            <span className="font-serif italic font-normal text-accent">indoor air calm</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Describe a room to calculate the ideal air purifier airflow and safest times to open
            windows based on today&apos;s air in {location.name}.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.05] border border-white/[0.08] text-xs text-foreground-secondary self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
          <span className="tabular-nums">
            Outdoor {location.name}: {displayAqi} {formatStandardName(aqiStandard)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Room Configuration Form */}
        <section
          aria-label="Room details"
          className="lg:col-span-5 atmosphere-card rounded-3xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent">
              <Home className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">About Your Room</h2>
              <p className="text-xs text-foreground-muted">Adjust values to see live sizing</p>
            </div>
          </div>

          {/* Room Type Liquid Glass Pills */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-foreground-secondary block">Room Type</span>
            <div className="flex flex-wrap gap-2">
              {(["Bedroom", "Living Room", "Home Office", "Kitchen", "General"] as const).map(
                (type) => {
                  const active = assessment.roomType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      {...liquidPointerProps}
                      aria-pressed={active}
                      onClick={() => setAssessment((prev) => ({ ...prev, roomType: type }))}
                      className={`lg-btn px-3.5 min-h-[38px] rounded-full text-xs font-medium ${
                        active ? "lg-btn-prominent font-semibold" : "lg-btn-glass"
                      }`}
                    >
                      <span>{type}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Room Floor Size */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="room-area" className="font-medium text-foreground-secondary">
                Floor Size
              </label>
              <span className="font-semibold text-foreground tabular-nums">
                {assessment.roomAreaSqMeters} m² (~{sqFtApprox} sq ft)
              </span>
            </div>
            <input
              id="room-area"
              type="range"
              min={6}
              max={80}
              step={1}
              value={assessment.roomAreaSqMeters}
              onChange={(e) =>
                setAssessment((prev) => ({
                  ...prev,
                  roomAreaSqMeters: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </div>

          {/* Ceiling Height */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="ceiling-height" className="font-medium text-foreground-secondary">
                Ceiling Height
              </label>
              <span className="font-semibold text-foreground tabular-nums">
                {assessment.ceilingHeightMeters.toFixed(1)} m
              </span>
            </div>
            <input
              id="ceiling-height"
              type="range"
              min={2.2}
              max={4.5}
              step={0.1}
              value={assessment.ceilingHeightMeters}
              onChange={(e) =>
                setAssessment((prev) => ({
                  ...prev,
                  ceilingHeightMeters: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </div>

          {/* Road Proximity */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-foreground-secondary block">
              How close is main road traffic?
            </span>
            <div
              role="group"
              aria-label="How close is main road traffic?"
              className="lg-glass-dock grid grid-cols-3 gap-1 p-1 rounded-2xl"
            >
              {(
                [
                  { value: "Away from roads", label: "Quiet park" },
                  { value: "Residential street", label: "Calm street" },
                  { value: "Near busy arterial road", label: "Main road" },
                ] as const
              ).map((opt) => {
                const active = assessment.roadProximity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setAssessment((prev) => ({ ...prev, roadProximity: opt.value }))
                    }
                    className={`lg-segment relative px-2 min-h-[38px] rounded-xl text-[11px] font-medium text-center ${
                      active ? "text-[#a9f5d0] font-semibold" : ""
                    }`}
                  >
                    {active && (
                      <MotionTabPill
                        layoutId="road-proximity-pill"
                        variant="mint"
                        className="rounded-xl"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cooking Fuel */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-foreground-secondary block">
              Primary Home Cooking Setup
            </span>
            <div
              role="group"
              aria-label="Primary Home Cooking Setup"
              className="lg-glass-dock grid grid-cols-3 gap-1 p-1 rounded-2xl"
            >
              {(
                [
                  { value: "LPG / Induction", label: "Gas / Induction" },
                  { value: "Solid Fuel / Wood", label: "Solid Fuel" },
                  { value: "Other", label: "Other" },
                ] as const
              ).map((opt) => {
                const active = assessment.cookingFuel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setAssessment((prev) => ({ ...prev, cookingFuel: opt.value }))
                    }
                    className={`lg-segment relative px-2 min-h-[38px] rounded-xl text-[11px] font-medium text-center ${
                      active ? "text-[#a9f5d0] font-semibold" : ""
                    }`}
                  >
                    {active && (
                      <MotionTabPill
                        layoutId="cooking-fuel-pill"
                        variant="mint"
                        className="rounded-xl"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Apple HIG Liquid Glass Toggle Switches */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              {...liquidPointerProps}
              aria-pressed={assessment.hasAirPurifier}
              onClick={() =>
                setAssessment((prev) => ({ ...prev, hasAirPurifier: !prev.hasAirPurifier }))
              }
              className="lg-btn lg-btn-glass w-full flex items-center justify-between gap-3 px-4 min-h-[50px] rounded-2xl text-xs font-medium text-left"
            >
              <span>I already run a HEPA air purifier here</span>
              <span
                aria-hidden="true"
                className={`w-12 h-7 rounded-full p-0.5 flex items-center transition-colors shrink-0 border border-white/15 shadow-inner ${
                  assessment.hasAirPurifier ? "bg-accent/85 justify-end" : "bg-black/35 justify-start"
                }`}
              >
                <motion.span
                  layout
                  transition={AERIS_SPRINGS.snappy}
                  className="w-6 h-6 rounded-full bg-gradient-to-b from-white to-white/85 shadow-md block border border-white/60"
                />
              </span>
            </button>

            <button
              type="button"
              {...liquidPointerProps}
              aria-pressed={assessment.indoorSmokeSources}
              onClick={() =>
                setAssessment((prev) => ({
                  ...prev,
                  indoorSmokeSources: !prev.indoorSmokeSources,
                }))
              }
              className="lg-btn lg-btn-glass w-full flex items-center justify-between gap-3 px-4 min-h-[50px] rounded-2xl text-xs font-medium text-left"
            >
              <span>Incense sticks or mosquito coils used indoors</span>
              <span
                aria-hidden="true"
                className={`w-12 h-7 rounded-full p-0.5 flex items-center transition-colors shrink-0 border border-white/15 shadow-inner ${
                  assessment.indoorSmokeSources
                    ? "bg-aeris-warning/85 justify-end"
                    : "bg-black/35 justify-start"
                }`}
              >
                <motion.span
                  layout
                  transition={AERIS_SPRINGS.snappy}
                  className="w-6 h-6 rounded-full bg-gradient-to-b from-white to-white/85 shadow-md block border border-white/60"
                />
              </span>
            </button>
          </div>
        </section>

        {/* Live Sizing & Sanctuary Guidance Right */}
        <div className="lg:col-span-7 space-y-5">
          {/* CADR Hero Card */}
          <section
            aria-label="Purifier sizing and open-window timing"
            className="atmosphere-card rounded-3xl p-6 sm:p-8 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="atmosphere-well rounded-2xl p-5 space-y-1.5">
                <span className="text-xs text-foreground-muted">Recommended Purifier Airflow</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-semibold text-accent tabular-nums">
                    {guidance.recommendedCADR}
                  </span>
                  <span className="text-sm text-foreground-secondary">m³/h CADR</span>
                </div>
                <span className="text-xs text-foreground-muted block tabular-nums">
                  Based on {guidance.roomVolumeM3} m³ volume at 5 clean changes/hr
                </span>
              </div>

              <div className="atmosphere-well rounded-2xl p-5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
                  <Wind className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>Best Window Timing Today</span>
                </div>
                <div className="text-base sm:text-lg font-semibold text-foreground leading-snug">
                  {guidance.optimalVentilationWindow}
                </div>
                <span className="text-xs text-foreground-secondary block">
                  {roomState.level === "seal"
                    ? "Keep closed + run HEPA / DIY filter"
                    : roomState.level === "caution"
                    ? "Brief airing in best window only"
                    : "Short cross-breeze refresh"}
                </span>
              </div>
            </div>

            {/* Live Proportional Room Airflow Blueprint */}
            <div className="atmosphere-well rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <Home className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {assessment.roomType} Footprint ({assessment.roomAreaSqMeters} m² ×{" "}
                    {assessment.ceilingHeightMeters.toFixed(1)}m)
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    roomState.level === "seal"
                      ? "bg-aeris-danger/15 text-aeris-danger border-aeris-danger/30"
                      : roomState.level === "caution"
                      ? "bg-aeris-warning/15 text-aeris-warning border-aeris-warning/30"
                      : "bg-accent/15 text-accent border-accent/30"
                  }`}
                >
                  {roomState.badgeText}
                </span>
              </div>

              <div className="relative min-h-[112px] rounded-xl bg-black/25 border border-white/[0.06] flex items-center justify-between gap-3 px-4 py-3 overflow-hidden">
                {/* Window Edge Indicator */}
                <div className="flex flex-col items-start gap-0.5 shrink-0">
                  <span className="text-[10px] font-medium text-foreground-muted">Windows</span>
                  <span
                    className={`text-xs font-semibold ${
                      roomState.level === "seal"
                        ? "text-aeris-danger"
                        : roomState.level === "caution"
                        ? "text-aeris-warning"
                        : "text-accent"
                    }`}
                  >
                    {roomState.windowStatus}
                  </span>
                </div>

                {/* Proportional Room Footprint */}
                <div className="flex-1 min-w-0 flex items-center justify-center">
                  <motion.div
                    style={{ maxWidth: "100%" }}
                    animate={{
                      width: `${Math.min(260, Math.max(96, 84 + assessment.roomAreaSqMeters * 2.2))}px`,
                      height: `${Math.min(82, Math.max(52, 40 + assessment.ceilingHeightMeters * 9))}px`,
                    }}
                    transition={AERIS_SPRINGS.gentle}
                    className="relative rounded-xl border border-dashed border-accent/45 bg-accent/[0.04] flex items-center justify-center px-3 overflow-hidden"
                  >
                    <svg
                      viewBox="0 0 96 36"
                      className="w-full max-w-[120px] h-9 text-accent/75 overflow-visible"
                      aria-hidden="true"
                    >
                      {[9, 18, 27].map((yPos, lineIdx) => (
                        <motion.path
                          key={yPos}
                          d={`M 4 ${yPos} Q 28 ${yPos - 5} 48 ${yPos} T 92 ${yPos}`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={assessment.hasAirPurifier ? 1.8 : 1.25}
                          strokeLinecap="round"
                          strokeDasharray="6 6"
                          animate={{
                            strokeDashoffset: [24, 0],
                            opacity:
                              assessment.hasAirPurifier || roomState.level === "safe" ? 0.9 : 0.35,
                          }}
                          transition={{
                            repeat: Infinity,
                            duration: assessment.hasAirPurifier ? 1.6 + lineIdx * 0.25 : 2.8,
                            ease: "linear",
                          }}
                        />
                      ))}
                    </svg>
                  </motion.div>
                </div>

                {/* Purifier Core Node */}
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <span className="text-[10px] font-medium text-foreground-muted">Purifier</span>
                  <span className="text-xs font-semibold text-foreground tabular-nums">
                    {assessment.hasAirPurifier ? "Active" : `${guidance.recommendedCADR} m³/h`}
                  </span>
                </div>
              </div>
            </div>

            <div className="atmosphere-well rounded-2xl p-4 flex items-start gap-3">
              {roomState.level !== "safe" ? (
                <AlertTriangle className="w-4 h-4 text-aeris-warning shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
                {guidance.ventilationWarning}
              </p>
            </div>
          </section>

          {/* Action Checklist */}
          <section aria-label="Home care recommendations" className="space-y-3">
            <h2 className="text-base font-semibold text-foreground">Practical Room Recommendations</h2>
            {guidance.recommendations.map((rec) => (
              <div key={rec.title} className="atmosphere-card rounded-3xl p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-semibold text-foreground">{rec.title}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                      rec.importance === "High"
                        ? "bg-aeris-warning/15 text-aeris-warning border-aeris-warning/30"
                        : "bg-accent/15 text-accent border-accent/30"
                    }`}
                  >
                    {rec.importance === "High" ? "Priority" : "Helpful"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
                  {rec.details}
                </p>
              </div>
            ))}

            <div className="atmosphere-card rounded-3xl p-5 sm:p-6 flex items-start gap-3">
              <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>Filter &amp; Placement Care</span>
                </h3>
                <p className="text-xs text-foreground-secondary leading-relaxed">
                  {guidance.purifierPlacementTip} {guidance.filterMaintenanceAdvice}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Practical Low-Cost & Zero-Cost Indoor Air Quality Hacks */}
      <section aria-label="Indoor air quality hacks" className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium text-accent">
              No Purifier Required • Community-Tested
            </span>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              Practical{" "}
              <span className="font-serif italic font-normal text-accent">indoor air quality hacks</span>
            </h2>
            <p className="text-xs sm:text-sm text-foreground-secondary">
              Free &amp; DIY methods to block winter smog infiltration in {location.name}, paired with the
              direct impact each step delivers for your home.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter indoor air hacks"
            className="lg-glass-dock inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full self-start sm:self-auto"
          >
            {(["All", "Zero Cost", "DIY & Sealing", "Kitchen & Habits"] as const).map((cat) => {
              const active = hackFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setHackFilter(cat)}
                  className={`lg-segment relative px-3 min-h-[34px] rounded-full text-[11px] font-medium whitespace-nowrap ${
                    active ? "text-[#a9f5d0] font-semibold" : ""
                  }`}
                >
                  {active && (
                    <MotionTabPill layoutId="iaq-hack-filter-pill" variant="mint" className="rounded-full" />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tailoredHacks.map((hack) => {
            const done = checkedHacks.includes(hack.id);
            return (
              <div
                key={hack.id}
                className={`atmosphere-card atmosphere-interactive rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 transition-opacity ${
                  done ? "opacity-80" : "opacity-100"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-accent/12 text-accent border border-accent/25">
                      {hack.costLabel}
                    </span>
                    {hack.smogPriority && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.05] text-foreground-secondary border border-white/[0.08]">
                        Winter Smog Hack
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {hack.title}
                  </h3>

                  <p className="text-xs text-foreground-secondary leading-relaxed">{hack.howTo}</p>
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl p-3 bg-accent/[0.07] border border-accent/20 text-xs text-foreground-secondary leading-relaxed">
                    <span className="font-semibold text-accent block mb-0.5">Direct impact</span>
                    {hack.directImpact}
                  </div>

                  <button
                    type="button"
                    {...liquidPointerProps}
                    aria-pressed={done}
                    onClick={() => toggleHack(hack.id)}
                    className={`lg-btn w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-full text-xs font-medium ${
                      done ? "lg-btn-prominent font-semibold" : "lg-btn-glass"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{done ? "Active in our home" : "Mark hack ready"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

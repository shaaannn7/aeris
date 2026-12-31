"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  Wind,
  Home,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  Leaf,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { MotionTabPill, RevealCard } from "@/components/ui/MotionPrimitives";
import { SpatialCard3D, SpatialLayer } from "@/components/ui/Spatial3D";
import { AERIS_DURATION, AERIS_EASE, AERIS_SPRINGS } from "@/lib/ui/motion-tokens";

type StepId = "locate" | "timing" | "protect";

interface StepChapter {
  id: StepId;
  num: string;
  label: string;
  shortLabel: string;
  title: string;
  summary: string;
  ctaLabel: string;
  ctaHref: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEPS: StepChapter[] = [
  {
    id: "locate",
    num: "01",
    label: "Winter Smog Radar",
    shortLabel: "01 Smog",
    title: "Track local smog inversions & city particulates",
    summary:
      "Detect calm-wind winter trapping, PM2.5 spikes, and roadside haze for your exact neighborhood—with shareable family & community advisories tailored to children and older relatives.",
    ctaLabel: "Explore live breakdown",
    ctaHref: "/dashboard/air-quality",
    icon: MapPin,
  },
  {
    id: "timing",
    num: "02",
    label: "Low-Emission Routines",
    shortLabel: "02 Routine",
    title: "Follow low-emission daily schedules built for your lifestyle",
    summary:
      "Shift school commutes, errands, and exercise into cleaner midday dispersion hours while GenAI matches traffic-safe transit swaps to your commute and household pace.",
    ctaLabel: "See your daily routine",
    ctaHref: "/dashboard/daily-plan",
    icon: Clock,
  },
  {
    id: "protect",
    num: "03",
    label: "Hacks & Direct Impact",
    shortLabel: "03 Impact",
    title: "Use indoor air hacks & see the direct impact of every swap",
    summary:
      "Apply free window-sealing, pre-exhaust, and DIY box-fan filter hacks alongside verified low-carbon alternatives—explaining exact PM2.5 exposure and CO₂e avoided across your community.",
    ctaLabel: "Open indoor hacks",
    ctaHref: "/dashboard/indoor-air",
    icon: Sparkles,
  },
];

const HOUR_SLOTS = [
  {
    id: "07",
    timeLabel: "7:00 AM",
    phase: "Morning Traffic Peak",
    aqi: 142,
    comfort: 44,
    wind: 4,
    temp: 22,
    skyColor: "#F49D60",
    verdict: "Heavy street haze • Prefer indoor stretching",
    sunX: 52,
    sunY: 74,
  },
  {
    id: "14",
    timeLabel: "2:00 PM",
    phase: "Peak Dispersal Window",
    aqi: 68,
    comfort: 89,
    wind: 14,
    temp: 29,
    skyColor: "#6EE7B7",
    verdict: "Fresh boundary breeze • Ideal for outdoor cardio",
    sunX: 160,
    sunY: 22,
  },
  {
    id: "20",
    timeLabel: "8:30 PM",
    phase: "Evening Inversion Cooling",
    aqi: 126,
    comfort: 52,
    wind: 5,
    temp: 23,
    skyColor: "#F5C26B",
    verdict: "Dust settling low • Close street windows + run HEPA",
    sunX: 268,
    sunY: 74,
  },
];

const ROOM_PRESETS = [
  { id: "bedroom", name: "Bedroom 20m²", cadr: 290, swapNote: "5 clean air changes / hr" },
  { id: "living", name: "Living Room 38m²", cadr: 550, swapNote: "Dual-zone HEPA circulation" },
];

export function HowItWorksShowcase() {
  const [activeStep, setActiveStep] = useState<StepId>("locate");
  const [hourIndex, setHourIndex] = useState(1); // Default to clean 2 PM peak window
  const [roomPresetId, setRoomPresetId] = useState("bedroom");
  const [signalFocus, setSignalFocus] = useState<"pm" | "breeze" | "uv">("pm");

  const selectedSlot = HOUR_SLOTS[hourIndex] || HOUR_SLOTS[1];
  const selectedRoom = ROOM_PRESETS.find((r) => r.id === roomPresetId) || ROOM_PRESETS[0];

  const activeChapter = STEPS.find((s) => s.id === activeStep) || STEPS[0];
  const stageTint =
    activeStep === "timing"
      ? selectedSlot.skyColor
      : activeStep === "protect"
        ? "#84E4B5"
        : "#6EE7B7";

  return (
    <section
      id="how-it-works"
      aria-label="Interactive walkthrough of how AERIS works"
      className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20"
    >
      <RevealCard>
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-2.5">
            <span className="text-xs font-medium text-accent">How AERIS Works</span>
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground leading-[1.08]">
              Three calm steps from{" "}
              <span className="font-serif italic font-normal tracking-normal pl-1 text-accent">
                sky signal to daily clarity.
              </span>
            </h2>
          </div>
          <p className="text-sm text-foreground-secondary max-w-md leading-relaxed">
            Try the interactive walkthrough below—switch chapters or scrub through hours to preview
            how AERIS adapts every recommendation to real conditions.
          </p>
        </div>

        {/* Interactive Split Experience (Stage visible first on mobile with compact pill switcher) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Mobile Compact Liquid Glass Chapter Switcher */}
          <div className="lg:hidden order-1">
            <div
              role="tablist"
              aria-label="Choose walkthrough step"
              className="lg-glass-dock grid grid-cols-3 gap-1 p-1 rounded-full"
            >
              {STEPS.map((step) => {
                const isSelected = step.id === activeStep;
                return (
                  <button
                    key={`mobile-${step.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveStep(step.id)}
                    className={`lg-segment relative min-h-[38px] px-2 rounded-full text-xs font-medium text-center truncate ${
                      isSelected ? "text-[#a9f5d0] font-semibold" : ""
                    }`}
                  >
                    {isSelected && <MotionTabPill layoutId="how-mobile-step-pill" variant="mint" />}
                    <span className="relative z-10">{step.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Left Narrative Stepper Cards */}
          <div
            role="tablist"
            aria-label="Walkthrough steps"
            className="order-3 lg:order-1 lg:col-span-5 flex flex-col justify-between gap-3"
          >
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isSelected = step.id === activeStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveStep(step.id)}
                  {...liquidPointerProps}
                  className={`relative text-left rounded-3xl p-5 sm:p-6 transition-colors border ${
                    isSelected
                      ? "atmosphere-card border-accent/35 shadow-card"
                      : "atmosphere-well border-white/[0.06] hover:bg-white/[0.05] opacity-80 hover:opacity-100"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="how-active-bar"
                      transition={AERIS_SPRINGS.pill}
                      aria-hidden="true"
                      className="hidden lg:block absolute left-1.5 top-6 bottom-6 w-1 rounded-full bg-accent"
                    />
                  )}

                  <div className="flex items-start gap-4">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border transition-colors ${
                        isSelected
                          ? "bg-accent/20 border-accent/40 text-accent"
                          : "bg-white/[0.05] border-white/[0.08] text-foreground-muted"
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-semibold tracking-wide ${
                            isSelected ? "text-accent" : "text-foreground-muted"
                          }`}
                        >
                          {step.num} • {step.label}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-semibold text-foreground leading-snug">
                        {step.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
                        {step.summary}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Live Interactive 3D Liquid Glass Simulator Stage */}
          <div className="order-2 lg:order-2 lg:col-span-7">
            <SpatialCard3D
              restRotateX={1.8}
              restRotateY={-3.2}
              maxTilt={5}
              perspective={1300}
              glareColor={`${stageTint}26`}
              className="h-full"
            >
              <div className="relative h-full">
                <div className="spatial-slab-edge hidden sm:block" aria-hidden="true" />
                <div className="atmosphere-card rounded-3xl p-6 sm:p-8 h-full flex flex-col justify-between gap-6 relative overflow-visible">
                  {/* Dynamic Reactive Horizon Aura */}
                  <div
                    className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl aurora-drift transition-colors duration-700"
                    style={{ backgroundColor: stageTint }}
                    aria-hidden="true"
                  />

                  {/* Top Stage Bar */}
                  <SpatialLayer
                    depth={14}
                    className="relative flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full bg-accent animate-pulse"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-foreground-secondary">
                        Interactive Walkthrough • Step {activeChapter.num}
                      </span>
                    </div>

                    <Link
                      href={activeChapter.ctaHref}
                      {...liquidPointerProps}
                      className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-full text-xs font-semibold text-accent"
                    >
                      <span>{activeChapter.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </SpatialLayer>

                  {/* Dynamic Interactive Stage Body */}
                  <div className="relative flex-1 flex flex-col justify-center min-h-[330px]">
                    <AnimatePresence mode="wait" initial={false}>
                      {activeStep === "locate" && (
                        <motion.div
                          key="stage-locate"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: AERIS_DURATION.normal, ease: AERIS_EASE.smooth }}
                          className="space-y-6"
                        >
                          {/* Signal Layer Filter Dock */}
                          <SpatialLayer
                            depth={18}
                            className="flex flex-wrap items-center justify-between gap-3"
                          >
                            <div
                              role="group"
                              aria-label="Inspect atmospheric layer"
                              className="lg-glass-dock inline-flex items-center gap-1 p-1 rounded-full"
                            >
                              {(
                                [
                                  { id: "pm", label: "Fine Dust" },
                                  { id: "breeze", label: "Breeze" },
                                  { id: "uv", label: "Sun & UV" },
                                ] as const
                              ).map((layer) => {
                                const active = signalFocus === layer.id;
                                return (
                                  <button
                                    key={layer.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setSignalFocus(layer.id)}
                                    className={`lg-segment relative px-3.5 min-h-[34px] rounded-full text-xs font-medium ${
                                      active ? "text-[#a9f5d0] font-semibold" : ""
                                    }`}
                                  >
                                    {active && (
                                      <MotionTabPill layoutId="how-locate-layer" variant="mint" />
                                    )}
                                    <span className="relative z-10">{layer.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <span className="text-xs text-foreground-muted">
                              Tap a signal layer to inspect
                            </span>
                          </SpatialLayer>

                          {/* 3D Tilted Atmospheric Orbital Radar Dish */}
                          <div className="atmosphere-well rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6">
                            <div
                              style={{ perspective: "850px" }}
                              className="relative w-44 h-44 flex items-center justify-center shrink-0"
                            >
                              <div
                                aria-hidden="true"
                                style={{
                                  transform: "rotateX(54deg) rotateY(-10deg)",
                                  transformStyle: "preserve-3d",
                                }}
                                className="absolute inset-0 flex items-center justify-center"
                              >
                                <span className="absolute inset-0 rounded-full border border-accent/30 animate-ping [animation-duration:4s]" />
                                <span className="absolute inset-3 rounded-full border border-accent/35" />
                                <span className="absolute inset-7 rounded-full border border-white/15 bg-accent/10" />
                              </div>

                              <SpatialLayer
                                depth={34}
                                className="relative text-center space-y-0.5 atmosphere-card rounded-2xl px-4 py-2.5 spatial-pop-shadow border border-white/15"
                              >
                                <MapPin
                                  className="w-4 h-4 text-accent mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="text-sm font-semibold text-foreground block">
                                  Jaipur
                                </span>
                                <span className="text-[11px] text-foreground-muted tabular-nums">
                                  26.91°N • 75.79°E
                                </span>
                              </SpatialLayer>
                            </div>

                            <div className="flex-1 w-full space-y-3">
                              <SpatialLayer depth={24}>
                                <div className="atmosphere-card rounded-2xl p-4 space-y-1 spatial-pop-shadow">
                                  <span className="text-[11px] font-medium text-accent block">
                                    {signalFocus === "pm"
                                      ? "Particulate Sensing"
                                      : signalFocus === "breeze"
                                        ? "Dispersion Airflow"
                                        : "Solar & Ground Ozone"}
                                  </span>
                                  <div className="text-2xl font-semibold text-foreground tabular-nums">
                                    {signalFocus === "pm"
                                      ? "34.6 µg/m³ PM2.5"
                                      : signalFocus === "breeze"
                                        ? "8.4 km/h SW"
                                        : "UV 5.4 • O3 58 µg/m³"}
                                  </div>
                                  <p className="text-xs text-foreground-secondary leading-relaxed">
                                    {signalFocus === "pm"
                                      ? "Calibrated hourly against US EPA & European scales so families see clear thresholds."
                                      : signalFocus === "breeze"
                                        ? "Gentle southwest flow begins clearing street-level winter smog around midday."
                                        : "Tracks how afternoon warmth disperses low-altitude smog clouds."}
                                  </p>
                                </div>
                              </SpatialLayer>

                              <SpatialLayer depth={14} className="grid grid-cols-2 gap-2.5 text-xs">
                                <div className="atmosphere-card rounded-2xl px-3.5 py-2.5">
                                  <span className="text-foreground-muted text-[11px] block">
                                    Zero hardware
                                  </span>
                                  <span className="font-medium text-foreground">
                                    Instant city lookup
                                  </span>
                                </div>
                                <div className="atmosphere-card rounded-2xl px-3.5 py-2.5">
                                  <span className="text-foreground-muted text-[11px] block">
                                    Global reach
                                  </span>
                                  <span className="font-medium text-foreground">
                                    US &amp; EU scales
                                  </span>
                                </div>
                              </SpatialLayer>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeStep === "timing" && (
                        <motion.div
                          key="stage-timing"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: AERIS_DURATION.normal, ease: AERIS_EASE.smooth }}
                          className="space-y-5"
                        >
                          {/* Interactive Time-of-Day Scrubber Pills */}
                          <SpatialLayer
                            depth={18}
                            className="flex flex-wrap items-center justify-between gap-3"
                          >
                            <div
                              role="group"
                              aria-label="Preview time of day"
                              className="lg-glass-dock inline-flex items-center gap-1 p-1 rounded-full"
                            >
                              {HOUR_SLOTS.map((slot, idx) => {
                                const active = hourIndex === idx;
                                return (
                                  <button
                                    key={slot.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setHourIndex(idx)}
                                    className={`lg-segment relative px-3.5 min-h-[34px] rounded-full text-xs font-medium tabular-nums ${
                                      active ? "text-white font-semibold" : ""
                                    }`}
                                  >
                                    {active && <MotionTabPill layoutId="how-hour-pill" />}
                                    <span className="relative z-10">{slot.timeLabel}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <span className="text-xs text-foreground-muted">
                              Click an hour to scrub sky
                            </span>
                          </SpatialLayer>

                          {/* 3D Solar & Air Dispersion Horizon Arc */}
                          <div className="atmosphere-well rounded-3xl p-5 sm:p-6 space-y-4">
                            <div
                              style={{ transform: "rotateX(22deg)", transformStyle: "preserve-3d" }}
                              className="relative h-24 w-full"
                            >
                              <svg
                                viewBox="0 0 320 90"
                                className="w-full h-full overflow-visible"
                                aria-hidden="true"
                              >
                                <path
                                  d="M 28 80 Q 160 -10 292 80"
                                  fill="none"
                                  stroke="rgba(255,255,255,0.14)"
                                  strokeWidth="2"
                                  strokeDasharray="4 5"
                                />
                                <motion.circle
                                  animate={{ cx: selectedSlot.sunX, cy: selectedSlot.sunY }}
                                  transition={AERIS_SPRINGS.gentle}
                                  r="13"
                                  fill={selectedSlot.skyColor}
                                  opacity="0.28"
                                />
                                <motion.circle
                                  animate={{ cx: selectedSlot.sunX, cy: selectedSlot.sunY }}
                                  transition={AERIS_SPRINGS.gentle}
                                  r="6"
                                  fill={selectedSlot.skyColor}
                                />
                              </svg>
                            </div>

                            <div className="flex flex-wrap items-end justify-between gap-4 pt-1 border-t border-white/[0.06]">
                              <SpatialLayer depth={20} className="space-y-1">
                                <span
                                  className="text-xs font-semibold block"
                                  style={{ color: selectedSlot.skyColor }}
                                >
                                  {selectedSlot.phase}
                                </span>
                                <div className="flex items-baseline gap-2.5">
                                  <span
                                    className="text-4xl font-semibold tabular-nums"
                                    style={{ color: selectedSlot.skyColor }}
                                  >
                                    {selectedSlot.aqi}
                                  </span>
                                  <span className="text-xs text-foreground-secondary tabular-nums">
                                    US AQI • {selectedSlot.temp}°C • Breeze {selectedSlot.wind} km/h
                                  </span>
                                </div>
                              </SpatialLayer>

                              <SpatialLayer
                                depth={32}
                                className="px-4 py-2 rounded-2xl bg-white/[0.07] border border-white/[0.14] text-right spatial-pop-shadow"
                              >
                                <span className="text-[11px] text-foreground-muted block">
                                  Comfort score
                                </span>
                                <span className="text-lg font-semibold text-accent tabular-nums">
                                  {selectedSlot.comfort}/100
                                </span>
                              </SpatialLayer>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-foreground pt-1">
                              <CheckCircle2
                                className="w-4 h-4 text-accent shrink-0"
                                aria-hidden="true"
                              />
                              <span>{selectedSlot.verdict}</span>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeStep === "protect" && (
                        <motion.div
                          key="stage-protect"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: AERIS_DURATION.normal, ease: AERIS_EASE.smooth }}
                          className="space-y-5"
                        >
                          {/* Room Sizing Mini Toggle */}
                          <SpatialLayer
                            depth={18}
                            className="flex flex-wrap items-center justify-between gap-3"
                          >
                            <div
                              role="group"
                              aria-label="Preview room size"
                              className="lg-glass-dock grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-2xl sm:rounded-full w-full sm:w-auto"
                            >
                              {ROOM_PRESETS.map((room) => {
                                const active = room.id === roomPresetId;
                                return (
                                  <button
                                    key={room.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setRoomPresetId(room.id)}
                                    className={`lg-segment relative px-3.5 min-h-[36px] rounded-xl sm:rounded-full text-xs font-medium whitespace-nowrap ${
                                      active ? "text-[#a9f5d0] font-semibold" : ""
                                    }`}
                                  >
                                    {active && (
                                      <MotionTabPill
                                        layoutId="how-room-pill"
                                        variant="mint"
                                        className="rounded-xl sm:rounded-full"
                                      />
                                    )}
                                    <span className="relative z-10">{room.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <span className="text-xs text-foreground-muted">
                              Compare 3D room volume
                            </span>
                          </SpatialLayer>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <SpatialLayer depth={26}>
                              <div className="atmosphere-well rounded-2xl p-5 space-y-2.5 spatial-pop-shadow h-full">
                                <div className="flex items-center gap-2 text-xs text-accent font-medium">
                                  <Home className="w-4 h-4" aria-hidden="true" />
                                  <span>Target Purifier Rating</span>
                                </div>
                                <div className="text-3xl font-semibold text-foreground tabular-nums">
                                  {selectedRoom.cadr}{" "}
                                  <span className="text-sm font-normal text-foreground-muted">
                                    m³/h
                                  </span>
                                </div>
                                <span className="text-xs text-foreground-secondary block">
                                  {selectedRoom.swapNote}
                                </span>
                              </div>
                            </SpatialLayer>

                            <SpatialLayer depth={26}>
                              <div className="atmosphere-well rounded-2xl p-5 space-y-2.5 spatial-pop-shadow h-full">
                                <div className="flex items-center gap-2 text-xs text-accent font-medium">
                                  <Leaf className="w-4 h-4" aria-hidden="true" />
                                  <span>Direct Swap Impact</span>
                                </div>
                                <div className="text-3xl font-semibold text-foreground tabular-nums">
                                  +2.10{" "}
                                  <span className="text-sm font-normal text-foreground-muted">
                                    kg CO₂e
                                  </span>
                                </div>
                                <span className="text-xs text-foreground-secondary block">
                                  Metro or school carpool cut tailpipe NO₂
                                </span>
                              </div>
                            </SpatialLayer>
                          </div>

                          {/* Mini AI Coach Conversation Preview */}
                          <SpatialLayer
                            depth={18}
                            className="atmosphere-well rounded-2xl p-4 space-y-2.5"
                          >
                            <div className="flex items-center gap-2 text-xs text-foreground-muted">
                              <MessageCircle
                                className="w-3.5 h-3.5 text-accent"
                                aria-hidden="true"
                              />
                              <span>AERIS GenAI Coach • Direct Impact Answer</span>
                            </div>
                            <p className="text-xs text-foreground-secondary leading-relaxed">
                              &ldquo;Press a rolled towel along balcony gaps at dusk and pre-exhaust
                              your kitchen—cutting indoor PM2.5 spikes by up to 70% tonight.&rdquo;
                            </p>
                          </SpatialLayer>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Bottom Quiet Assurance Strip */}
                  <div className="relative pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>Environmental guidance only • Open-Meteo &amp; CPCB data</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-foreground-secondary">
                      <Wind className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>Mobile-ready family workflow</span>
                    </span>
                  </div>
                </div>
              </div>
            </SpatialCard3D>
          </div>
        </div>
      </RevealCard>
    </section>
  );
}

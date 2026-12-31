"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, MessageCircle, ArrowRight, ShieldAlert } from "lucide-react";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { RevealCard } from "@/components/ui/MotionPrimitives";
import { INDIAN_CITY_PRESETS } from "@/lib/store/aeris-store";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";

const DEMO_CHAT_SNAPSHOT = generateRealisticDemoSnapshot(
  INDIAN_CITY_PRESETS[0],
  "CPCB",
  new Date("2026-11-26T09:00:00+05:30")
);
const DEMO_CHAT_BEST_WINDOW = getBestWindow(DEMO_CHAT_SNAPSHOT);

export function HeroChatPreview() {
  return (
    <section
      aria-label="Sample GenAI family conversation"
      className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12"
    >
      <RevealCard>
        <div className="atmosphere-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Grounded GenAI Assistant</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Real questions,{" "}
              <span className="font-serif italic font-normal text-accent">verified answers.</span>
            </h2>
            <p className="text-sm text-foreground-secondary leading-relaxed">
              Every answer reads your household profile and computed CPCB forecast—never inventing
              AQI scores or unverified claims.
            </p>
            <div className="pt-1">
              <Link
                href="/dashboard/assistant"
                {...liquidPointerProps}
                className="lg-btn lg-btn-glass inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full text-xs font-semibold text-accent"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Ask the AI Coach</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex justify-end">
              <div className="rounded-2xl rounded-tr-md bg-accent text-background px-4 py-3 text-xs sm:text-sm font-semibold max-w-md shadow-subtle">
                Can my 8-year-old play cricket outdoors today in New Delhi?
              </div>
            </div>

            <div className="atmosphere-well rounded-2xl rounded-tl-md p-4 sm:p-5 space-y-2.5 border border-white/[0.1]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-accent">
                  AERIS Family Shield • CPCB AQI {Math.round(DEMO_CHAT_SNAPSHOT.aqi)} (
                  {DEMO_CHAT_SNAPSHOT.category})
                </span>
                <span className="text-foreground-muted">Sample Delhi winter preview</span>
              </div>
              <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
                <strong className="text-foreground">Keep cricket indoors today.</strong> With PM2.5
                near{" "}
                <strong className="text-foreground">
                  {Math.round(DEMO_CHAT_SNAPSHOT.pollutants.pm2_5.value ?? 196)} µg/m³
                </strong>{" "}
                and calm winter wind ({DEMO_CHAT_SNAPSHOT.weather.windSpeedKmh} km/h), running kids
                breathe ~4.8× more fine particles. Keep windows shut and use warm-up drills indoors;
                save brief essential outings for{" "}
                <strong className="text-foreground">{DEMO_CHAT_BEST_WINDOW.suggestedWindow}</strong>{" "}
                with an N95 mask.
              </p>
              <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-3 text-[11px] text-foreground-secondary">
                <span className="px-2.5 py-0.5 rounded-full bg-accent/15 text-accent font-medium">
                  Direct exposure impact: ~78% less PM2.5 inhaled indoors
                </span>
                <span className="inline-flex items-center gap-1 text-foreground-muted">
                  <ShieldAlert className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
                  <span>Guidance only — not medical advice</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </RevealCard>
    </section>
  );
}

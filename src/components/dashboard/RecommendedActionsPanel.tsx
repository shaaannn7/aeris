"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Wind, Home, Activity, ArrowRight } from "lucide-react";
import { EnvironmentalSnapshot } from "@/types/environment";
import { getVentilationAdvice, toCpcbEquivalentAqi } from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

interface RecommendedActionsPanelProps {
  snapshot: EnvironmentalSnapshot;
}

export function RecommendedActionsPanel({ snapshot }: RecommendedActionsPanelProps) {
  const cpcbEquiv = toCpcbEquivalentAqi(
    snapshot.aqi,
    snapshot.aqiStandard,
    snapshot.pollutants.cpcb_aqi
  );
  const ventAdvice = getVentilationAdvice(cpcbEquiv);
  const bestWindow = getBestWindow(snapshot);
  const isHighOrAbove = cpcbEquiv > 200;
  const isModerateOrAbove = cpcbEquiv > 100;

  const recommendations = [
    {
      icon: Wind,
      title: isHighOrAbove
        ? "Seal windows & run purifier"
        : isModerateOrAbove
          ? "Airing only in best window"
          : "Fresh cross-breeze refresh",
      detail: ventAdvice.shortAdvice,
    },
    {
      icon: Activity,
      title: isModerateOrAbove
        ? "Shift morning walks & workouts"
        : "Ideal pace for outdoor exercise",
      detail: isModerateOrAbove
        ? `Cold mornings trap winter smog. Wait until ${bestWindow.suggestedWindow} or exercise indoors.`
        : `Moderate breathing stays comfortable outside — choose parks or calm residential streets.`,
    },
    {
      icon: ShieldCheck,
      title: isHighOrAbove
        ? "Fitted N95/FFP2 respirator required outside"
        : "Keep fitted mask ready",
      detail: isHighOrAbove
        ? "Cloth and surgical masks miss PM2.5. Pinch the nose bridge of a genuine N95 mask tightly."
        : `Useful near main roads, school pickup lanes, and evening traffic junctions (${Math.round(snapshot.weather.temperatureC)}°C).`,
    },
    {
      icon: Home,
      title: "Wet-mop floors & skip incense/coils",
      detail:
        "Wet mopping prevents dust from bouncing back to children's breathing height; skip incense/mosquito coils indoors.",
    },
  ];

  return (
    <section
      aria-label="Practical daily habits"
      className="atmosphere-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">Helpful Steps for Today</h2>
            <p className="text-xs text-foreground-secondary">
              Rule-verified guidance for {snapshot.location.name}
            </p>
          </div>
          <Link
            href="/dashboard/daily-plan"
            {...liquidPointerProps}
            className="lg-btn lg-btn-glass px-3.5 min-h-[34px] inline-flex items-center rounded-full text-xs font-medium text-accent whitespace-nowrap"
          >
            <span>Full Plan</span>
          </Link>
        </div>

        <div className="space-y-2.5">
          {recommendations.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="atmosphere-well rounded-2xl p-3.5 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-xl bg-accent/12 border border-accent/25 flex items-center justify-center text-accent shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h3 className="text-sm font-medium text-foreground">{item.title}</h3>
                  <p className="text-xs text-foreground-secondary leading-relaxed">{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Link
        href="/dashboard/daily-plan"
        {...liquidPointerProps}
        className="lg-btn lg-btn-glass w-full flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full text-xs font-semibold"
      >
        <span>Build Your Daily Schedule</span>
        <ArrowRight className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
      </Link>
    </section>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import {
  RefreshCw,
  AlertCircle,
  Wind,
  Home,
  Leaf,
  ArrowUpRight,
  Compass,
  ShieldCheck,
} from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { RevealCard } from "@/components/ui/MotionPrimitives";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { getVentilationAdvice, toCpcbEquivalentAqi } from "@/services/environment/cpcb-aqi";
import { AQIHeroEditorial } from "@/components/dashboard/AQIHeroEditorial";
import { AIBriefingPanel } from "@/components/dashboard/AIBriefingPanel";
import { HourlyTrendChart } from "@/components/dashboard/HourlyTrendChart";
import { CompactWeatherPanel } from "@/components/dashboard/CompactWeatherPanel";
import { OutdoorWindowCard } from "@/components/dashboard/OutdoorWindowCard";
import { RecommendedActionsPanel } from "@/components/dashboard/RecommendedActionsPanel";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardOverviewPage() {
  const {
    location,
    aqiStandard,
    user,
    snapshot,
    isLoadingEnvironment,
    environmentError,
    refreshEnvironmentalData,
    totalSavedKgCO2e,
    completedImpactActions,
  } = useAerisStore();

  const firstName = user.name?.split(" ")[0] || "Friend";
  const greeting = getTimeGreeting();

  if (isLoadingEnvironment && !snapshot) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Consumer Personal Greeting Header */}
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-0.5 sm:space-y-1 min-w-0">
          <p className="text-xs font-medium text-accent">
            {greeting}, {firstName}
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Today in{" "}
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
          aria-label={
            isLoadingEnvironment ? "Updating... live city data" : "Refresh reading — live city data"
          }
          className="lg-btn lg-btn-glass inline-flex items-center gap-2 px-3.5 sm:px-4 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-medium disabled:opacity-50 shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-accent ${isLoadingEnvironment ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">
            {isLoadingEnvironment ? "Updating..." : "Refresh reading"}
          </span>
          <span className="sm:hidden">{isLoadingEnvironment ? "Updating..." : "Refresh"}</span>
        </button>
      </div>

      {environmentError && (
        <div
          role="alert"
          className="atmosphere-card rounded-2xl p-4 border-aeris-danger/40 flex items-center gap-3 text-sm text-aeris-danger"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{environmentError}</span>
        </div>
      )}

      {snapshot && (
        <div className="flex flex-col gap-5 md:gap-6">
          {/* Live Daily Glance Bar: below AQI hero on mobile (<768px), above on tablet/desktop */}
          {(() => {
            const bestWindow = getBestWindow(snapshot);
            const cpcbEquiv = toCpcbEquivalentAqi(
              snapshot.aqi,
              aqiStandard,
              snapshot.pollutants.cpcb_aqi
            );
            const ventAdvice = getVentilationAdvice(cpcbEquiv);
            return (
              <div className="order-2 md:order-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="atmosphere-card rounded-2xl px-4 py-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
                    <Compass className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-foreground-muted block">
                      Best outdoor window
                    </span>
                    <span className="text-xs font-semibold text-foreground tabular-nums truncate block">
                      {bestWindow.suggestedWindow}
                    </span>
                  </div>
                </div>

                <div className="atmosphere-card rounded-2xl px-4 py-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
                    <Home className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-foreground-muted block">Home windows</span>
                    <span className="text-xs font-semibold text-foreground leading-snug block">
                      {ventAdvice.shortAdvice}
                    </span>
                  </div>
                </div>

                <div className="atmosphere-card rounded-2xl px-4 py-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-foreground-muted block">Carbon progress</span>
                    <span className="text-xs font-semibold text-accent tabular-nums truncate block">
                      {totalSavedKgCO2e.toFixed(2)} kg CO₂e saved
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Primary Asymmetric Sky Hero + Today's Health Guidance (first on mobile <768px) */}
          <div className="order-1 md:order-2 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8">
              <AQIHeroEditorial
                snapshot={snapshot}
                locationName={location.name}
                countryName={location.country}
                standard={aqiStandard}
              />
            </div>
            <div className="lg:col-span-4">
              <AIBriefingPanel snapshot={snapshot} user={user} />
            </div>
          </div>

          {/* 24h Trend + Outdoor Weather Comfort */}
          <div className="order-3 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8">
              <HourlyTrendChart hourlyData={snapshot.hourlyForecast} standard={aqiStandard} />
            </div>
            <div className="lg:col-span-4">
              <CompactWeatherPanel weather={snapshot.weather} />
            </div>
          </div>

          {/* Activity Window Timing + Everyday Habits */}
          <div className="order-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7">
              <OutdoorWindowCard snapshot={snapshot} />
            </div>
            <div className="lg:col-span-5">
              <RecommendedActionsPanel snapshot={snapshot} />
            </div>
          </div>

          {/* Explore Your Spaces & Impact Summary Cards */}
          <div className="order-5 grid grid-cols-1 md:grid-cols-3 gap-5">
            <RevealCard delay={0}>
              <Link
                href="/dashboard/air-quality"
                className="atmosphere-card atmosphere-interactive rounded-3xl p-6 flex items-start justify-between gap-4 group h-full"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-2xl bg-accent/12 border border-accent/25 flex items-center justify-center text-accent">
                    <Wind className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-semibold text-foreground">
                    What&apos;s in the Air
                  </h2>
                  <p className="text-xs text-foreground-secondary leading-relaxed">
                    Explore PM2.5, ozone, CO, NO2, dust particles, and WHO health limits.
                  </p>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-foreground-muted group-hover:text-accent shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </RevealCard>

            <RevealCard delay={0.06}>
              <Link
                href="/dashboard/indoor-air"
                className="atmosphere-card atmosphere-interactive rounded-3xl p-6 flex items-start justify-between gap-4 group h-full"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-2xl bg-accent/12 border border-accent/25 flex items-center justify-center text-accent">
                    <Home className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-semibold text-foreground">
                    Home Air Care &amp; Hacks
                  </h2>
                  <p className="text-xs text-foreground-secondary leading-relaxed">
                    Size purifier CADR, find low-cost DIY room hacks, and check safe window timing.
                  </p>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-foreground-muted group-hover:text-accent shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </RevealCard>

            <RevealCard delay={0.12}>
              <Link
                href="/dashboard/impact"
                className="atmosphere-card atmosphere-interactive rounded-3xl p-6 flex items-start justify-between gap-4 group h-full"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-2xl bg-accent/12 border border-accent/25 flex items-center justify-center text-accent">
                    <Leaf className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-semibold text-foreground">
                    Family &amp; Community Impact
                  </h2>
                  <p className="text-xs text-foreground-secondary leading-relaxed tabular-nums">
                    {totalSavedKgCO2e.toFixed(2)} kg CO₂e saved across{" "}
                    {completedImpactActions.length} logged choices &amp; community swaps.
                  </p>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-foreground-muted group-hover:text-accent shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </RevealCard>
          </div>
        </div>
      )}
    </div>
  );
}

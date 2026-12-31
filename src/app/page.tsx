"use client";

import React from "react";
import Link from "next/link";
import {
  Wind,
  ArrowRight,
  Compass,
  CalendarCheck,
  Home,
  Leaf,
  Check,
  ShieldAlert,
} from "lucide-react";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { AtmosphericScrollProgress, RevealCard } from "@/components/ui/MotionPrimitives";
import { SpatialCard3D, SpatialLayer } from "@/components/ui/Spatial3D";
import { HeroInteractiveCard } from "@/components/landing/HeroInteractiveCard";
import { HeroChatPreview } from "@/components/landing/HeroChatPreview";
import { HowItWorksShowcase } from "@/components/landing/HowItWorksShowcase";
import { SkipToMainLink } from "@/components/ui/SkipToMainLink";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background bg-sky-horizon text-foreground flex flex-col">
      <AtmosphericScrollProgress />
      <SkipToMainLink />

      {/* Header: Brand + Section Links + Sign in + One Primary Action */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-background/80 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0 min-h-[44px]">
            <div className="lg-btn lg-btn-icon w-9 h-9 rounded-full flex items-center justify-center text-accent">
              <Wind className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="font-semibold tracking-tight text-base text-foreground">AERIS</span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-1 lg-glass-dock p-1 rounded-full"
          >
            <a
              href="#live-preview"
              className="lg-segment px-4 py-1.5 rounded-full text-xs font-medium text-foreground-secondary hover:text-foreground"
            >
              Live CPCB Air
            </a>
            <a
              href="#your-day"
              className="lg-segment px-4 py-1.5 rounded-full text-xs font-medium text-foreground-secondary hover:text-foreground"
            >
              Everyday Life
            </a>
            <a
              href="#how-it-works"
              className="lg-segment px-4 py-1.5 rounded-full text-xs font-medium text-foreground-secondary hover:text-foreground"
            >
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-3.5 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-medium text-foreground-secondary hover:text-foreground hover:bg-white/[0.06] transition-colors"
            >
              <span>Sign in</span>
            </Link>
            <Link
              href="/dashboard"
              {...liquidPointerProps}
              className="inline-flex items-center justify-center gap-1.5 lg-btn lg-btn-pearl px-4 sm:px-5 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-semibold"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 lg:pt-16 pb-12 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Editorial Copy Left */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full lg-glass-dock text-xs font-medium text-foreground-secondary">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" aria-hidden="true" />
                <span>GenAI Assistant for Indian Families &amp; Communities</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-foreground leading-[1.06]">
                Navigate winter smog.
                <br />
                <span className="font-serif italic font-normal text-accent">
                  Protect every breath.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-foreground-secondary leading-relaxed max-w-xl">
                Built for families and neighbourhood RWAs facing urban air pollution—get GenAI
                low-emission daily routines, budget-aware indoor hacks, and cleaner alternatives
                with transparent calculations of your impact.
              </p>

              {/* Exactly ONE Primary Hero CTA + One Quiet Secondary Action */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/onboarding"
                  {...liquidPointerProps}
                  className="lg-btn lg-btn-prominent inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-full text-sm font-semibold"
                >
                  <span>Get my family&apos;s plan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard"
                  {...liquidPointerProps}
                  className="lg-btn lg-btn-glass inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-full text-sm font-medium text-foreground"
                >
                  <span>Check your city&apos;s air</span>
                </Link>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-foreground-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>India CPCB 6-band forecasts</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>Low-budget indoor air hacks</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>No sensors needed</span>
                </span>
              </div>
            </div>

            {/* Live/Sample Winter Smog Observatory Right */}
            <HeroInteractiveCard />
          </div>
        </section>

        {/* Grounded GenAI Family Q&A Preview */}
        <HeroChatPreview />

        {/* Asymmetric Editorial Bento */}
        <section
          id="your-day"
          className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14"
        >
          <div className="max-w-2xl space-y-2.5 mb-8">
            <span className="text-xs font-medium text-accent">
              Built for families &amp; housing societies
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Clarity through{" "}
              <span className="font-serif italic font-normal tracking-normal pl-1 text-accent">
                winter smog &amp; daily life.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-foreground-secondary leading-relaxed">
              Numbers come strictly from verified atmospheric &amp; emission equations; GenAI
              translates them into simple English or Hindi guidance.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <RevealCard className="lg:col-span-7" delay={0}>
              <SpatialCard3D maxTilt={4} perspective={1150} className="h-full">
                <div className="atmosphere-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 h-full relative">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-3 max-w-md">
                      <SpatialLayer
                        depth={22}
                        className="w-11 h-11 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent"
                      >
                        <Compass className="w-5 h-5" aria-hidden="true" />
                      </SpatialLayer>
                      <SpatialLayer depth={14}>
                        <h3 className="text-xl font-semibold text-foreground">
                          Best Daytime Window Radar
                        </h3>
                        <p className="text-sm text-foreground-secondary leading-relaxed mt-1.5">
                          Flags cold early-morning temperature inversions and highlights the
                          cleanest daytime hours for school runs, errands, and gentle walks.
                        </p>
                      </SpatialLayer>
                    </div>
                    <SpatialLayer
                      depth={28}
                      className="atmosphere-well rounded-2xl px-4 py-3 text-left sm:text-right shrink-0 border border-white/[0.1]"
                    >
                      <span className="text-[11px] text-foreground-secondary block">
                        Daytime dispersal window
                      </span>
                      <span className="text-base font-semibold text-accent">Computed hourly</span>
                    </SpatialLayer>
                  </div>

                  <div className="atmosphere-well rounded-2xl p-4 grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-foreground-muted block text-[11px]">
                        Early mornings
                      </span>
                      <span className="font-semibold text-aeris-veryPoor">Inversion hazard</span>
                    </div>
                    <div>
                      <span className="text-foreground-muted block text-[11px]">Midday lull</span>
                      <span className="font-semibold text-accent">Lowest PM2.5</span>
                    </div>
                    <div>
                      <span className="text-foreground-muted block text-[11px]">AQI &gt; 200</span>
                      <span className="font-semibold text-foreground">Keep sealed</span>
                    </div>
                  </div>
                </div>
              </SpatialCard3D>
            </RevealCard>

            <RevealCard className="lg:col-span-5" delay={0.06}>
              <SpatialCard3D maxTilt={4} perspective={1150} className="h-full">
                <div className="atmosphere-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 h-full">
                  <div className="space-y-3">
                    <SpatialLayer
                      depth={22}
                      className="w-11 h-11 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent"
                    >
                      <Home className="w-5 h-5" aria-hidden="true" />
                    </SpatialLayer>
                    <SpatialLayer depth={14}>
                      <h3 className="text-xl font-semibold text-foreground">
                        Budget Indoor Air Hacks
                      </h3>
                      <p className="text-sm text-foreground-secondary leading-relaxed mt-1.5">
                        Wet-mopping protocols, DIY box-fan filters (Corsi-Rosenthal), kitchen
                        exhaust timing, door gap seals, and exact room purifier CADR sizing.
                      </p>
                    </SpatialLayer>
                  </div>
                  <div className="atmosphere-well rounded-2xl px-4 py-3 flex items-center justify-between text-xs border border-white/[0.09]">
                    <span className="text-foreground-secondary">No purifier? DIY options</span>
                    <span className="font-semibold text-accent">₹0 – ₹2,000 hacks</span>
                  </div>
                </div>
              </SpatialCard3D>
            </RevealCard>

            <RevealCard className="lg:col-span-5" delay={0.1}>
              <SpatialCard3D maxTilt={4} perspective={1150} className="h-full">
                <div className="atmosphere-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 h-full">
                  <div className="space-y-3">
                    <SpatialLayer
                      depth={22}
                      className="w-11 h-11 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent"
                    >
                      <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                    </SpatialLayer>
                    <SpatialLayer depth={14}>
                      <h3 className="text-xl font-semibold text-foreground">
                        Three-Part Personalized Plan
                      </h3>
                      <p className="text-sm text-foreground-secondary leading-relaxed mt-1.5">
                        Organizes your day into Low-Emission Routine, Indoor Hacks, and Sustainable
                        Alternatives tailored to asthma, kids, elders, and commute mode.
                      </p>
                    </SpatialLayer>
                  </div>
                  <div className="atmosphere-well rounded-2xl px-4 py-3 flex items-center justify-between text-xs border border-white/[0.09]">
                    <span className="text-foreground-secondary">Available in</span>
                    <span className="font-semibold text-foreground">English &amp; हिंदी</span>
                  </div>
                </div>
              </SpatialCard3D>
            </RevealCard>

            <RevealCard className="lg:col-span-7" delay={0.14}>
              <SpatialCard3D maxTilt={4} perspective={1150} className="h-full">
                <div className="atmosphere-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 h-full">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-3 max-w-md">
                      <SpatialLayer
                        depth={22}
                        className="w-11 h-11 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent"
                      >
                        <Leaf className="w-5 h-5" aria-hidden="true" />
                      </SpatialLayer>
                      <SpatialLayer depth={14}>
                        <h3 className="text-xl font-semibold text-foreground">
                          Verified Impact Math &amp; Society Actions
                        </h3>
                        <p className="text-sm text-foreground-secondary leading-relaxed mt-1.5">
                          Every card shows family PM2.5 exposure reduction, CO2 &amp; particulate
                          savings, an expandable &ldquo;How we calculated this&rdquo; proof, and RWA
                          burning reports.
                        </p>
                      </SpatialLayer>
                    </div>
                    <SpatialLayer
                      depth={28}
                      className="atmosphere-well rounded-2xl px-4 py-3 text-left sm:text-right shrink-0 border border-white/[0.1]"
                    >
                      <span className="text-[11px] text-foreground-secondary block">
                        Calculation transparency
                      </span>
                      <span className="text-base font-semibold text-accent">Formula shown</span>
                    </SpatialLayer>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-white/[0.08]">
                    <div>
                      <span className="text-foreground-muted block text-[11px]">Exposure math</span>
                      <span className="font-medium text-foreground">PM2.5 × breath rate</span>
                    </div>
                    <div>
                      <span className="text-foreground-muted block text-[11px]">Emissions</span>
                      <span className="font-medium text-foreground">Cited CPCB factors</span>
                    </div>
                    <div>
                      <span className="text-foreground-muted block text-[11px]">Society share</span>
                      <span className="font-medium text-accent">WhatsApp alerts</span>
                    </div>
                  </div>
                </div>
              </SpatialCard3D>
            </RevealCard>
          </div>
        </section>

        {/* Interactive Walkthrough Showcase */}
        <HowItWorksShowcase />

        {/* Closing Warm CTA Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-16">
          <RevealCard>
            <div className="atmosphere-card rounded-3xl p-8 sm:p-12 text-center space-y-6 relative overflow-hidden">
              <div
                className="pointer-events-none absolute inset-x-0 -top-20 h-44 bg-accent/15 blur-3xl aurora-drift"
                aria-hidden="true"
              />
              <div className="relative max-w-xl mx-auto space-y-4">
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                  Wake up to{" "}
                  <span className="font-serif italic font-normal text-accent">safer mornings.</span>
                </h2>
                <p className="text-sm sm:text-base text-foreground-secondary">
                  Personalize AERIS for your home, elders, children, and neighbourhood in under 60
                  seconds.
                </p>
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3 pt-2">
                  <Link
                    href="/onboarding"
                    {...liquidPointerProps}
                    className="lg-btn lg-btn-prominent inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-full text-sm font-semibold"
                  >
                    <span>Get my family&apos;s plan</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/dashboard"
                    {...liquidPointerProps}
                    className="lg-btn lg-btn-glass inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-full text-sm font-medium"
                  >
                    <span>Check your city&apos;s air</span>
                  </Link>
                </div>
                <p className="pt-2 inline-flex items-center justify-center gap-1.5 text-xs text-foreground-muted">
                  <ShieldAlert className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>
                    Guidance only — not medical advice. Seek medical care immediately for severe
                    breathing symptoms.
                  </span>
                </p>
              </div>
            </div>
          </RevealCard>
        </section>
      </main>

      <footer className="border-t border-white/[0.08] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-foreground-secondary">
          <div className="flex items-center gap-2">
            <Wind className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span className="font-medium text-foreground">AERIS</span>
            <span>— Winter Smog &amp; Clean Air Companion</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/dashboard" className="hover:text-foreground transition-colors py-2">
              Dashboard
            </Link>
            <Link
              href="/dashboard/daily-plan"
              className="hover:text-foreground transition-colors py-2"
            >
              Daily Plan
            </Link>
            <Link
              href="/dashboard/indoor-air"
              className="hover:text-foreground transition-colors py-2"
            >
              Indoor Hacks
            </Link>
            <Link
              href="/dashboard/assistant"
              className="hover:text-foreground transition-colors py-2"
            >
              AI Coach
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

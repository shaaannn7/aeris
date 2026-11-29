"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sun,
  Wind,
  CalendarCheck,
  Home,
  Leaf,
  MessageCircle,
  Sparkles,
  Users,
  MapPin,
  ChevronDown,
  Menu,
  X,
  Settings,
} from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { LocationPickerModal } from "./LocationPickerModal";
import { MobileExpandableTabBar } from "./MobileExpandableTabBar";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { AnimatePresence, motion } from "framer-motion";
import {
  AtmosphericScrollProgress,
  MotionTabPill,
  RouteTransitionShell,
} from "@/components/ui/MotionPrimitives";
import { AERIS_DURATION, AERIS_EASE } from "@/lib/ui/motion-tokens";

interface NavItem {
  nameKey: keyof ReturnType<typeof getLocaleStrings>["nav"];
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { nameKey: "today", href: "/dashboard", icon: Sun },
  { nameKey: "airQuality", href: "/dashboard/air-quality", icon: Wind },
  { nameKey: "dailyPlan", href: "/dashboard/daily-plan", icon: CalendarCheck },
  { nameKey: "indoorCare", href: "/dashboard/indoor-air", icon: Home },
  { nameKey: "cleanHabits", href: "/dashboard/sustainable-living", icon: Leaf },
  { nameKey: "aiCoach", href: "/dashboard/assistant", icon: MessageCircle },
  { nameKey: "impact", href: "/dashboard/impact", icon: Sparkles },
  { nameKey: "community", href: "/dashboard/community", icon: Users },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { location, snapshot, aqiStandard, setAqiStandard, language, setLanguage, user } =
    useAerisStore();
  const t = getLocaleStrings(language);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsLocationModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="min-h-dvh bg-background bg-sky-horizon text-foreground flex flex-col">
      <AtmosphericScrollProgress />
      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-accent focus:text-background focus:text-xs focus:font-semibold"
      >
        Skip to content
      </a>

      {/* Consumer Floating Liquid Glass Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-background/70 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand + Active City Liquid Pill (City switcher hidden on <768px where bottom City Card owns it) */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0 min-h-[44px]">
              <div className="lg-btn lg-btn-icon w-9 h-9 rounded-full flex items-center justify-center text-accent">
                <Wind className="w-4 h-4" aria-hidden="true" />
              </div>
              <span className="font-semibold tracking-tight text-base text-foreground">AERIS</span>
            </Link>

            <span className="text-white/15 hidden md:inline" aria-hidden="true">
              /
            </span>

            <button
              type="button"
              {...liquidPointerProps}
              onClick={() => setIsLocationModalOpen(true)}
              aria-label={`Current city: ${location.name}. Click to change city`}
              className="hidden md:flex lg-btn lg-btn-glass items-center gap-1.5 px-3.5 min-h-[38px] rounded-full text-xs font-medium min-w-0 max-w-[220px]"
            >
              <MapPin className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span className="truncate">{location.name}</span>
              <ChevronDown className="w-3 h-3 text-foreground-muted shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Center GlassEffectContainer Pill Navigation (Desktop) with Glide Lens */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-0.5 lg-glass-dock p-1 rounded-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`lg-segment relative px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                    isActive
                      ? "text-white font-semibold"
                      : "text-foreground-secondary hover:text-white"
                  }`}
                >
                  {isActive && <MotionTabPill layoutId="desktop-nav-pill" />}
                  <span className="relative z-10">{t.nav[item.nameKey]}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Quick Actions (Desktop/Tablet controls; mobile duplicates removed for bottom expandable bar) */}
          <div className="flex items-center gap-2 shrink-0">
            {snapshot && (
              <div className="flex md:hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full lg-glass-dock text-[11px] text-foreground-secondary tabular-nums">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"
                  aria-hidden="true"
                />
                <span>{Math.round(snapshot.weather.temperatureC)}°C</span>
                <span className="text-foreground-muted">•</span>
                <span className="truncate max-w-[96px] sm:max-w-[120px]">
                  {snapshot.weather.conditionDescription}
                </span>
              </div>
            )}

            {/* Language Switcher (EN / HI) */}
            <button
              type="button"
              {...liquidPointerProps}
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              aria-label={`Switch language to ${language === "en" ? "Hindi" : "English"}`}
              className="hidden md:inline-flex items-center justify-center px-2.5 min-h-[34px] rounded-full lg-glass-dock text-[11px] font-semibold text-foreground hover:text-accent transition-colors"
            >
              {language === "en" ? "हि" : "EN"}
            </button>

            {/* Liquid Glass Segmented CPCB/US/EU Control with Sliding Thumb */}
            <div
              role="group"
              aria-label="AQI reporting standard"
              className="hidden md:flex items-center lg-glass-dock p-0.5 rounded-full"
            >
              {(["CPCB", "US", "EU"] as const).map((std) => (
                <button
                  key={std}
                  type="button"
                  aria-pressed={aqiStandard === std}
                  onClick={() => setAqiStandard(std)}
                  className={`lg-segment relative px-2.5 min-h-[30px] rounded-full text-[11px] font-medium ${
                    aqiStandard === std
                      ? "text-[#a9f5d0] font-semibold"
                      : "text-foreground-secondary"
                  }`}
                >
                  {aqiStandard === std && (
                    <MotionTabPill layoutId="header-standard-pill" variant="mint" />
                  )}
                  <span className="relative z-10">{std === "CPCB" ? "CPCB" : std}</span>
                </button>
              ))}
            </div>

            <Link
              href="/dashboard/settings"
              {...liquidPointerProps}
              aria-label="Profile & Settings"
              className={`hidden md:flex lg-btn w-9 h-9 rounded-full items-center justify-center text-xs font-semibold ${
                pathname === "/dashboard/settings"
                  ? "lg-btn-prominent"
                  : "lg-btn-icon text-foreground"
              }`}
              title={`${user.name} — Settings`}
            >
              <span>{user.name.slice(0, 2).toUpperCase()}</span>
            </Link>

            {/* Tablet-only Liquid Glass Drawer Trigger (Mobile <768px uses expandable bottom bar) */}
            <button
              type="button"
              {...liquidPointerProps}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="hidden md:flex lg:hidden lg-btn lg-btn-icon w-11 h-11 items-center justify-center rounded-full text-foreground"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Tablet Liquid Glass Drawer (768px–1023px) */}
        <AnimatePresence mode="wait">
          {mobileMenuOpen && (
            <motion.nav
              key="tablet-drawer"
              initial={{ opacity: 0, transform: "translateY(-8px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-6px)" }}
              transition={{ duration: AERIS_DURATION.fast, ease: AERIS_EASE.smooth }}
              aria-label="Full navigation menu"
              className="hidden md:block lg:hidden border-t border-white/[0.07] bg-secondary-bg/95 backdrop-blur-2xl p-4 space-y-2 max-h-[75dvh] overflow-y-auto overscroll-contain"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {NAV_ITEMS.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`lg-btn flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-medium min-h-[44px] ${
                        isActive ? "lg-btn-prominent font-semibold" : "lg-btn-glass"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.nav[item.nameKey]}</span>
                    </Link>
                  );
                })}
                <Link
                  href="/dashboard/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`lg-btn flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-medium min-h-[44px] ${
                    pathname === "/dashboard/settings"
                      ? "lg-btn-prominent font-semibold"
                      : "lg-btn-glass"
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.settings}</span>
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                <div
                  role="group"
                  aria-label="AQI reporting standard"
                  className="flex items-center gap-1.5"
                >
                  {(["CPCB", "US", "EU"] as const).map((std) => (
                    <button
                      key={std}
                      type="button"
                      aria-pressed={aqiStandard === std}
                      onClick={() => setAqiStandard(std)}
                      className={`px-3 min-h-[44px] rounded-full text-xs font-medium border ${
                        aqiStandard === std
                          ? "bg-accent/15 text-accent border-accent/35 font-semibold"
                          : "bg-white/[0.03] text-foreground-secondary border-white/[0.08]"
                      }`}
                    >
                      {std === "CPCB" ? "Indian AQI (CPCB)" : std}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setLanguage(language === "en" ? "hi" : "en")}
                  className="px-3.5 min-h-[44px] rounded-full text-xs font-semibold bg-white/[0.04] border border-white/[0.08] text-foreground"
                >
                  {language === "en" ? "हिंदी में देखें" : "Switch to English"}
                </button>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Content Viewport (bottom padding = dock height + 12px + safe-area-inset-bottom clearance) */}
      <main
        id="main-content"
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 md:pt-8 pb-[calc(var(--aeris-mobile-dock-h,56px)+24px+env(safe-area-inset-bottom,0px))] md:pb-12"
      >
        <RouteTransitionShell routeKey={pathname}>{children}</RouteTransitionShell>
      </main>

      {/* Mobile Expandable Floating Liquid Glass Tab Bar (< 768px only) */}
      <MobileExpandableTabBar onOpenCitySearch={() => setIsLocationModalOpen(true)} />

      {/* Global City Picker Modal */}
      <LocationPickerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
      />
    </div>
  );
}

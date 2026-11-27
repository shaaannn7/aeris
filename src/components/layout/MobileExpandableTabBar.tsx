"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, PanInfo, useReducedMotion } from "framer-motion";
import {
  CalendarCheck,
  Check,
  Compass,
  HeartPulse,
  Home,
  LayoutGrid,
  Leaf,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  Sun,
  Users,
  Wind,
  X,
} from "lucide-react";
import { INDIAN_CITY_PRESETS, useAerisStore } from "@/lib/store/aeris-store";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { AQIStandard, FamilyStatus, HealthFlag } from "@/types/environment";
import { useVisualViewportKeyboard } from "@/hooks/useVisualViewportKeyboard";

type ExpandableSheet = "city" | "family" | "more" | null;

const HEALTH_FLAG_LABELS: Record<HealthFlag, string> = {
  asthma_copd: "Asthma / COPD",
  heart_condition: "Heart care",
  pregnancy: "Pregnancy",
  elderly: "Senior (60+)",
  young_child: "Child (<12)",
};

const FAMILY_STATUS_OPTIONS: Array<{
  value: FamilyStatus;
  sublabel: string;
}> = [
  { value: "Everyone home", sublabel: "Keep windows shut, run the exhaust while cooking" },
  { value: "Kids at school", sublabel: "N95 for the school run, indoor play after" },
  { value: "Someone unwell", sublabel: "Rest indoors, purifier in their room" },
];

const MORE_GRID_ITEMS = [
  {
    key: "airQuality" as const,
    href: "/dashboard/air-quality",
    icon: Wind,
    hint: "PM2.5, PM10 & toxins",
  },
  {
    key: "indoorCare" as const,
    href: "/dashboard/indoor-air",
    icon: Home,
    hint: "CADR & window rules",
  },
  {
    key: "cleanHabits" as const,
    href: "/dashboard/sustainable-living",
    icon: Leaf,
    hint: "Swaps & emission cuts",
  },
  {
    key: "impact" as const,
    href: "/dashboard/impact",
    icon: Sparkles,
    hint: "Your avoided CO₂e",
  },
];

const MORE_PATHS = new Set(MORE_GRID_ITEMS.map((item) => item.href));

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const MORPH_SPRING = {
  type: "spring" as const,
  stiffness: 410,
  damping: 33,
  mass: 0.85,
};

export function MobileExpandableTabBar({
  onOpenCitySearch,
}: {
  onOpenCitySearch: () => void;
}) {
  const pathname = usePathname();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { isKeyboardOpen } = useVisualViewportKeyboard();

  const {
    location,
    setLocation,
    snapshot,
    aqiStandard,
    setAqiStandard,
    language,
    setLanguage,
    user,
    updateUserPreferences,
    totalSavedKgCO2e,
  } = useAerisStore();

  const t = getLocaleStrings(language);
  const [activeSheet, setActiveSheet] = useState<ExpandableSheet>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const cityTriggerRef = useRef<HTMLButtonElement | null>(null);
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const familyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerTypeRef = useRef<Exclude<ExpandableSheet, null> | null>(null);
  const prevPathnameRef = useRef<string>(pathname);

  const closeSheet = useCallback((restoreFocus: boolean) => {
    const triggerToRestore = lastTriggerTypeRef.current;
    setActiveSheet(null);
    if (restoreFocus && triggerToRestore) {
      // Wait for React to commit the re-mounted collapsed bar trigger before returning focus
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const target =
            triggerToRestore === "city"
              ? cityTriggerRef.current
              : triggerToRestore === "family"
              ? familyTriggerRef.current
              : moreTriggerRef.current;
          target?.focus();
        });
      });
    }
  }, []);

  const openSheet = useCallback(
    (sheet: Exclude<ExpandableSheet, null>) => {
      if (activeSheet === sheet) {
        closeSheet(true);
        return;
      }
      lastTriggerTypeRef.current = sheet;
      setActiveSheet(sheet);
    },
    [activeSheet, closeSheet]
  );

  // Automatically collapse when the router path changes (route change never steals focus back)
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setActiveSheet(null);
    }
  }, [pathname]);

  // Collapse if the software keyboard opens
  useEffect(() => {
    if (isKeyboardOpen && activeSheet) {
      setActiveSheet(null);
    }
  }, [isKeyboardOpen, activeSheet]);

  // Trap keyboard focus inside open card and handle Escape to close + restore trigger focus
  useEffect(() => {
    if (!activeSheet) return;

    const frame = requestAnimationFrame(() => {
      const el = containerRef.current;
      if (!el) return;
      const focusables = Array.from(
        el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((node) => node.offsetParent !== null);
      focusables[0]?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeSheet(true);
        return;
      }
      if (e.key === "Tab") {
        const el = containerRef.current;
        if (!el) return;
        const focusables = Array.from(
          el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((node) => node.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!current || current === first || !el.contains(current)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!current || current === last || !el.contains(current)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeSheet, closeSheet]);

  const roundedAqi = snapshot ? Math.round(snapshot.aqi) : null;
  const aqiDetail = useMemo(
    () => (roundedAqi !== null ? getAQIDetail(roundedAqi, aqiStandard) : null),
    [roundedAqi, aqiStandard]
  );
  const stdName = formatStandardName(aqiStandard);
  const bestWindow = useMemo(
    () => (snapshot ? getBestWindow(snapshot) : null),
    [snapshot]
  );
  const cpcbEquiv = useMemo(
    () =>
      roundedAqi !== null
        ? toCpcbEquivalentAqi(roundedAqi, aqiStandard, snapshot?.pollutants.cpcb_aqi)
        : 0,
    [roundedAqi, aqiStandard, snapshot?.pollutants.cpcb_aqi]
  );
  const ventAdvice = useMemo(() => getVentilationAdvice(cpcbEquiv), [cpcbEquiv]);

  const userInitials = (user.name || "AR").trim().slice(0, 2).toUpperCase() || "AR";
  const currentFamilyStatus: FamilyStatus = user.familyStatus || "Everyone home";
  const activeFlags = user.healthFlags || [];
  const isMoreRouteActive = MORE_PATHS.has(pathname);

  const primaryTabs = [
    {
      id: "today",
      href: "/dashboard",
      activeLabel: t.nav.today,
      a11yLabel: t.nav.today,
      icon: Sun,
      isActive: pathname === "/dashboard",
      isCoach: false,
    },
    {
      id: "plan",
      href: "/dashboard/daily-plan",
      activeLabel: t.nav.planShort,
      a11yLabel: t.nav.dailyPlan,
      icon: CalendarCheck,
      isActive: pathname === "/dashboard/daily-plan",
      isCoach: false,
    },
    {
      id: "coach",
      href: "/dashboard/assistant",
      activeLabel: t.nav.coachShort,
      a11yLabel: t.nav.aiCoach,
      icon: MessageCircle,
      isActive: pathname === "/dashboard/assistant",
      isCoach: true,
    },
    {
      id: "society",
      href: "/dashboard/community",
      activeLabel: t.nav.community,
      a11yLabel: t.nav.community,
      icon: Users,
      isActive: pathname === "/dashboard/community",
      isCoach: false,
    },
  ];

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 56 || info.velocity.y > 320) {
      closeSheet(true);
    }
  };

  const isExpanded = activeSheet !== null;
  const dockHiddenForKeyboard = isKeyboardOpen && !isExpanded;

  return (
    <div
      className={`md:hidden fixed inset-0 z-40 pointer-events-none transition-[opacity,transform] duration-200 ${
        dockHiddenForKeyboard ? "opacity-0 translate-y-6" : "opacity-100 translate-y-0"
      }`}
      aria-hidden={dockHiddenForKeyboard || undefined}
      data-testid="mobile-expandable-dock-root"
      data-keyboard-hidden={dockHiddenForKeyboard ? "true" : "false"}
    >
      {/* Dim Backdrop on Expansion */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            key="mobile-dock-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.1 : 0.18 }}
            onClick={() => closeSheet(true)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px] pointer-events-auto"
            aria-hidden="true"
            data-testid="mobile-dock-backdrop"
          />
        )}
      </AnimatePresence>

      {/* Bottom Anchored Morphing Capsule (12px + safe-area-inset-bottom) */}
      <div
        className="fixed inset-x-0 flex justify-center px-1.5 sm:px-3"
        style={{ bottom: "calc(12px + env(safe-area-inset-bottom, 0px))" }}
      >
        <motion.div
          ref={containerRef}
          layout={!prefersReducedMotion}
          transition={prefersReducedMotion ? { duration: 0.14 } : MORPH_SPRING}
          drag={isExpanded && !prefersReducedMotion ? "y" : false}
          dragConstraints={{ top: 0, bottom: 160 }}
          dragElastic={{ top: 0.04, bottom: 0.42 }}
          onDragEnd={isExpanded ? handleDragEnd : undefined}
          role={isExpanded ? "dialog" : undefined}
          aria-modal={isExpanded ? "true" : undefined}
          aria-labelledby={
            activeSheet === "city"
              ? "mobile-city-card-title"
              : activeSheet === "family"
              ? "mobile-family-card-title"
              : activeSheet === "more"
              ? "mobile-more-card-title"
              : undefined
          }
          id={isExpanded ? `mobile-${activeSheet}-sheet` : "mobile-dock-bar"}
          style={{
            originY: 1,
            borderRadius: isExpanded ? 26 : 32,
          }}
          className={`aeris-mobile-dock overflow-hidden ${
            dockHiddenForKeyboard ? "pointer-events-none" : "pointer-events-auto"
          } ${
            isExpanded
              ? "w-[min(420px,calc(100vw-16px))] max-h-[78dvh] flex flex-col"
              : "w-[min(376px,calc(100vw-12px))] p-1"
          }`}
        >
          {!isExpanded ? (
            <motion.div
              key="dock-collapsed-row"
              initial={prefersReducedMotion ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.14 }}
              ref={(el) => {
                if (el && el.parentElement) {
                  document.documentElement.style.setProperty(
                    "--aeris-mobile-dock-h",
                    `${el.parentElement.offsetHeight}px`
                  );
                }
              }}
              className="flex items-center justify-between gap-0.5 w-full"
            >
              {/* Left: Expandable City + AQI Chip (dot + AQI number only; city in aria-label) */}
              <button
                ref={cityTriggerRef}
                type="button"
                tabIndex={dockHiddenForKeyboard ? -1 : 0}
                onClick={() => openSheet("city")}
                aria-expanded={activeSheet === "city"}
                aria-controls="mobile-city-sheet"
                aria-label={`${location.name}, ${stdName} ${
                  roundedAqi !== null ? roundedAqi : "--"
                } ${aqiDetail?.category || "Loading"}. Open city and AQI card`}
                className="shrink-0 min-w-[44px] h-[44px] px-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] flex items-center justify-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: aqiDetail?.colorHex || "#84e4b5" }}
                  aria-hidden="true"
                />
                <span
                  className="text-xs font-bold tabular-nums leading-none"
                  style={{ color: aqiDetail?.colorHex || "#f4f7f5" }}
                >
                  {roundedAqi !== null ? roundedAqi : "—"}
                </span>
              </button>

              {/* Center: 5 Slots in <nav> — all >=44px targets with >=11px labels */}
              <nav
                aria-label="Mobile bottom navigation"
                className="flex items-center justify-around flex-1 min-w-0 gap-0.5"
              >
                {primaryTabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <Link
                      key={tab.id}
                      href={tab.href}
                      tabIndex={dockHiddenForKeyboard ? -1 : 0}
                      aria-label={tab.a11yLabel}
                      aria-current={tab.isActive ? "page" : undefined}
                      className={`relative flex flex-col items-center justify-center rounded-full min-w-[44px] h-[44px] px-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        tab.isCoach
                          ? tab.isActive
                            ? "px-1.5 bg-accent text-[#06130C] border border-white/40 shadow-[0_8px_22px_-4px_rgba(132,228,181,0.65)] font-semibold"
                            : "px-1.5 bg-accent/20 text-accent border border-accent/45 shadow-[0_0_18px_-5px_rgba(132,228,181,0.45)] font-medium"
                          : tab.isActive
                          ? "px-1.5 text-[#b6f8d7] font-semibold"
                          : "text-foreground-secondary hover:text-foreground"
                      }`}
                    >
                      {!tab.isCoach && tab.isActive && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : "mobile-tab-mint-pill"}
                          transition={{ type: "spring", stiffness: 460, damping: 36 }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-accent/20 border border-accent/45 pointer-events-none"
                        />
                      )}
                      <Icon className="w-4 h-4 shrink-0 relative z-10" aria-hidden="true" />
                      <span className="text-[11px] leading-[1.1] mt-0.5 whitespace-nowrap relative z-10">
                        {tab.activeLabel}
                      </span>
                    </Link>
                  );
                })}

                {/* 5th Slot: More Grid Trigger */}
                <button
                  ref={moreTriggerRef}
                  type="button"
                  tabIndex={dockHiddenForKeyboard ? -1 : 0}
                  onClick={() => openSheet("more")}
                  aria-expanded={activeSheet === "more"}
                  aria-controls="mobile-more-sheet"
                  aria-current={isMoreRouteActive ? "true" : undefined}
                  aria-label="More sections: Air Quality, Indoor Care, Clean Habits, Impact"
                  className={`relative flex flex-col items-center justify-center rounded-full min-w-[44px] h-[44px] px-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isMoreRouteActive
                      ? "px-1.5 text-[#b6f8d7] font-semibold"
                      : "text-foreground-secondary hover:text-foreground"
                  }`}
                >
                  {isMoreRouteActive && (
                    <motion.span
                      layoutId={prefersReducedMotion ? undefined : "mobile-tab-mint-pill"}
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-accent/20 border border-accent/45 pointer-events-none"
                    />
                  )}
                  <LayoutGrid className="w-4 h-4 shrink-0 relative z-10" aria-hidden="true" />
                  <span className="text-[11px] leading-[1.1] mt-0.5 whitespace-nowrap relative z-10">
                    {t.nav.more}
                  </span>
                </button>
              </nav>

              {/* Right: Expandable Family Avatar ("AR") */}
              <button
                ref={familyTriggerRef}
                type="button"
                tabIndex={dockHiddenForKeyboard ? -1 : 0}
                onClick={() => openSheet("family")}
                aria-expanded={activeSheet === "family"}
                aria-controls="mobile-family-sheet"
                aria-label={`Family profile for ${user.name}, status ${currentFamilyStatus}. Open family card`}
                className={`shrink-0 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-xs font-semibold relative focus:outline-none focus-visible:ring-2 focus-visible:ring-accent border ${
                  pathname === "/dashboard/settings"
                    ? "bg-accent/20 border-accent/55 text-[#b6f8d7]"
                    : "bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.16] text-foreground"
                }`}
              >
                <span>{userInitials}</span>
                <span className="sr-only">{currentFamilyStatus}</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={`sheet-content-${activeSheet}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.16 }}
              className="flex flex-col overflow-y-auto overscroll-contain max-h-[78dvh]"
            >
              {/* Swipe Down Grabber Bar */}
              <div className="pt-2.5 pb-1 flex justify-center shrink-0 touch-none">
                <span className="w-10 h-1 rounded-full bg-white/25" aria-hidden="true" />
              </div>

              {/* CITY CARD */}
              {activeSheet === "city" && (
                <div className="px-4 pb-4 pt-1 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                      <h2
                        id="mobile-city-card-title"
                        className="text-sm font-semibold text-foreground truncate"
                      >
                        {location.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => closeSheet(true)}
                      aria-label="Close city card"
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-foreground-secondary hover:text-foreground shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Current AQI + Band Colour & Label */}
                  <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-foreground-secondary">
                          {stdName}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span
                            className="text-3xl font-bold tabular-nums leading-none"
                            style={{ color: aqiDetail?.colorHex || "#f4f7f5" }}
                          >
                            {roundedAqi !== null ? roundedAqi : "—"}
                          </span>
                          {aqiDetail && (
                            <span
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                              style={{
                                color: aqiDetail.colorHex,
                                backgroundColor: aqiDetail.bgHex,
                                borderColor: `${aqiDetail.colorHex}55`,
                              }}
                            >
                              {aqiDetail.label}
                            </span>
                          )}
                        </div>
                      </div>

                      {snapshot && (
                        <div className="text-right text-[11px] text-foreground-secondary shrink-0">
                          <div className="font-medium text-foreground">
                            {Math.round(snapshot.weather.temperatureC)}°C •{" "}
                            {snapshot.weather.conditionDescription}
                          </div>
                          <div className="text-foreground-muted">
                            PM2.5 {snapshot.pollutants.pm2_5.value ?? "—"} µg/m³
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Best Outdoor Window (Canonical Selector) */}
                    {bestWindow && (
                      <div className="pt-2 border-t border-white/[0.07] flex items-start justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-accent font-medium shrink-0">
                          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.bestOutdoorWindow}</span>
                        </div>
                        <span className="font-semibold text-foreground tabular-nums text-right">
                          {bestWindow.suggestedWindow}
                        </span>
                      </div>
                    )}
                    {snapshot && (
                      <p className="text-[11px] text-foreground-secondary leading-snug">
                        {ventAdvice.shortAdvice}
                      </p>
                    )}
                  </div>

                  {/* CPCB / US / EU Toggle */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-foreground-secondary block">
                      AQI Reporting Standard
                    </span>
                    <div
                      role="group"
                      aria-label="Mobile AQI reporting standard"
                      className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]"
                    >
                      {(["CPCB", "US", "EU"] as AQIStandard[]).map((std) => (
                        <button
                          key={std}
                          type="button"
                          aria-pressed={aqiStandard === std}
                          onClick={() => setAqiStandard(std)}
                          className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                            aqiStandard === std
                              ? "bg-accent text-[#06130C]"
                              : "text-foreground-secondary hover:text-foreground hover:bg-white/[0.05]"
                          }`}
                        >
                          {std === "CPCB" ? "CPCB (India)" : std}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* City Switcher */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-foreground-secondary">
                        Switch city
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSheet(null);
                          onOpenCitySearch();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline min-h-[44px] px-2"
                      >
                        <Search className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Search all</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {INDIAN_CITY_PRESETS.map((city) => {
                        const isSelected =
                          location.name.toLowerCase() === city.name.toLowerCase();
                        return (
                          <button
                            key={city.name}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setLocation(city)}
                            className={`min-h-[44px] px-3 rounded-xl text-left text-xs font-medium flex items-center justify-between border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                              isSelected
                                ? "bg-accent/18 border-accent/45 text-[#b6f8d7] font-semibold"
                                : "bg-[#171f26] border-white/[0.1] !text-[#b8c4bf]"
                            }`}
                          >
                            <span className="truncate">{city.name}</span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* FAMILY CARD */}
              {activeSheet === "family" && (
                <div className="px-4 pb-4 pt-1 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-xs font-semibold text-accent shrink-0">
                        {userInitials}
                      </div>
                      <div className="min-w-0">
                        <h2
                          id="mobile-family-card-title"
                          className="text-sm font-semibold text-foreground truncate"
                        >
                          {user.name}
                        </h2>
                        <p className="text-[11px] text-foreground-secondary truncate">
                          {user.householdSize} members • {user.householdFocus || "Family"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => closeSheet(true)}
                      aria-label="Close family card"
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-foreground-secondary hover:text-foreground shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Household Summary: Sensitive flags + dedicated Home row */}
                  <div className="rounded-2xl bg-[#161e24] border border-white/[0.09] p-3 space-y-2.5">
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                        <HeartPulse className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                        <span>Sensitive flags</span>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {activeFlags.length > 0 ? (
                          activeFlags.map((flag) => (
                            <span
                              key={flag}
                              className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[11px] font-medium text-foreground"
                            >
                              {HEALTH_FLAG_LABELS[flag] || flag}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-foreground-muted">
                            No sensitive respiratory flags set
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <Home className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                        <span>Home</span>
                      </span>
                      <span className="text-foreground-secondary text-right">
                        {user.hasPurifier ? "HEPA purifier" : "No purifier"} •{" "}
                        {user.cookingFuel || "LPG / Induction"}
                      </span>
                    </div>
                  </div>

                  {/* Status Menu (updates plan context) */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-foreground-secondary block">
                      Today&apos;s household status
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Household today status"
                      className="space-y-1.5"
                    >
                      {FAMILY_STATUS_OPTIONS.map((opt) => {
                        const checked = currentFamilyStatus === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            onClick={() => updateUserPreferences({ familyStatus: opt.value })}
                            className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                              checked
                                ? "bg-accent/18 border-accent/45 text-[#b6f8d7]"
                                : "bg-[#171f26] border-white/[0.1] text-[#b8c4bf]"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-foreground">
                                {opt.value}
                              </div>
                              <div className="text-[11px] text-foreground-secondary leading-snug">
                                {opt.sublabel}
                              </div>
                            </div>
                            {checked && (
                              <Check className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Language + Edit Profile */}
                  <div className="flex items-center gap-2 pt-1">
                    <div
                      role="group"
                      aria-label="App language"
                      className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] shrink-0"
                    >
                      {(["en", "hi"] as const).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          aria-pressed={language === lang}
                          onClick={() => setLanguage(lang)}
                          className={`min-h-[44px] min-w-[48px] px-2.5 rounded-lg text-xs font-semibold ${
                            language === lang
                              ? "bg-accent text-[#06130C]"
                              : "text-foreground-secondary hover:text-foreground"
                          }`}
                        >
                          {lang === "en" ? "EN" : "हिंदी"}
                        </button>
                      ))}
                    </div>

                    <Link
                      href="/dashboard/settings"
                      onClick={() => setActiveSheet(null)}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.14] text-xs font-semibold text-foreground inline-flex items-center justify-center text-center"
                    >
                      Edit family profile
                    </Link>
                  </div>
                </div>
              )}

              {/* MORE GRID */}
              {activeSheet === "more" && (
                <div className="px-4 pb-4 pt-1 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2
                      id="mobile-more-card-title"
                      className="text-sm font-semibold text-foreground"
                    >
                      More sections
                    </h2>
                    <button
                      type="button"
                      onClick={() => closeSheet(true)}
                      aria-label="Close more sections"
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-foreground-secondary hover:text-foreground"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {MORE_GRID_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setActiveSheet(null)}
                          className="min-h-[68px] p-3 rounded-2xl border border-white/[0.1] bg-[#161e24] text-foreground flex flex-col justify-between gap-2 transition-none focus:outline-none focus:bg-[#161e24] focus:border-white/[0.1] focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-accent/60 focus-visible:bg-accent/15"
                        >
                          <Icon
                            className="w-4 h-4 text-foreground-secondary"
                            aria-hidden="true"
                          />
                          <div>
                            <div className="text-xs font-semibold">{t.nav[item.key]}</div>
                            <div className="text-[11px] text-foreground-muted">
                              {item.key === "impact"
                                ? `${totalSavedKgCO2e} kg CO₂e saved`
                                : item.hint}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

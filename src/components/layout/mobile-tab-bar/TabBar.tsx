"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ExpandableSheet, MOBILE_DOCK_COPY, MORE_TRIGGER_ICON } from "@/config/mobile-navigation";
import { FamilyStatus } from "@/types/environment";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { getLocaleStrings } from "@/lib/i18n/strings";

type AQIDetailInfo = ReturnType<typeof getAQIDetail>;

interface PrimaryTabItem {
  id: string;
  href: string;
  activeLabel: string;
  a11yLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
  isCoach: boolean;
}

interface TabBarProps {
  pathname: string;
  locationName: string;
  stdName: string;
  roundedAqi: number | null;
  aqiDetail: AQIDetailInfo | null;
  userName: string;
  userInitials: string;
  currentFamilyStatus: FamilyStatus;
  activeSheet: ExpandableSheet;
  isMoreRouteActive: boolean;
  dockHiddenForKeyboard: boolean;
  prefersReducedMotion: boolean;
  primaryTabs: PrimaryTabItem[];
  t: ReturnType<typeof getLocaleStrings>;
  cityTriggerRef: React.RefObject<HTMLButtonElement>;
  moreTriggerRef: React.RefObject<HTMLButtonElement>;
  familyTriggerRef: React.RefObject<HTMLButtonElement>;
  onOpenSheet: (sheet: Exclude<ExpandableSheet, null>) => void;
}

/** Renders the collapsed floating bottom capsule dock with city AQI trigger, primary nav links, More button, and family avatar. */
export function TabBar({
  pathname,
  locationName,
  stdName,
  roundedAqi,
  aqiDetail,
  userName,
  userInitials,
  currentFamilyStatus,
  activeSheet,
  isMoreRouteActive,
  dockHiddenForKeyboard,
  prefersReducedMotion,
  primaryTabs,
  t,
  cityTriggerRef,
  moreTriggerRef,
  familyTriggerRef,
  onOpenSheet,
}: TabBarProps) {
  const MoreIcon = MORE_TRIGGER_ICON;

  return (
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
        onClick={() => onOpenSheet("city")}
        aria-expanded={activeSheet === "city"}
        aria-controls="mobile-city-sheet"
        aria-label={`${locationName}, ${stdName} ${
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
          onClick={() => onOpenSheet("more")}
          aria-expanded={activeSheet === "more"}
          aria-controls="mobile-more-sheet"
          aria-current={isMoreRouteActive ? "true" : undefined}
          aria-label={MOBILE_DOCK_COPY.moreAriaLabel}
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
          <MoreIcon className="w-4 h-4 shrink-0 relative z-10" aria-hidden="true" />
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
        onClick={() => onOpenSheet("family")}
        aria-expanded={activeSheet === "family"}
        aria-controls="mobile-family-sheet"
        aria-label={`${userInitials} — Family profile for ${userName}, status ${currentFamilyStatus}. Open family card`}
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
  );
}

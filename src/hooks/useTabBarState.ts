"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PanInfo, useReducedMotion } from "framer-motion";
import { useAerisStore } from "@/lib/store/aeris-store";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { FamilyStatus } from "@/types/environment";
import { useVisualViewportKeyboard } from "@/hooks/useVisualViewportKeyboard";
import {
  ExpandableSheet,
  FOCUSABLE_SELECTOR,
  MORE_PATHS,
  PRIMARY_NAV_ICONS,
} from "@/config/mobile-navigation";

/** Manages expandable sheet state, focus trapping, route/keyboard auto-collapse, and telemetry labels for the mobile dock. */
export function useTabBarState() {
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
      const focusables = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (node) => node.offsetParent !== null
      );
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
        const focusables = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (node) => node.offsetParent !== null
        );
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
  const bestWindow = useMemo(() => (snapshot ? getBestWindow(snapshot) : null), [snapshot]);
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
      icon: PRIMARY_NAV_ICONS.today,
      isActive: pathname === "/dashboard",
      isCoach: false,
    },
    {
      id: "plan",
      href: "/dashboard/daily-plan",
      activeLabel: t.nav.planShort,
      a11yLabel: t.nav.dailyPlan,
      icon: PRIMARY_NAV_ICONS.plan,
      isActive: pathname === "/dashboard/daily-plan",
      isCoach: false,
    },
    {
      id: "coach",
      href: "/dashboard/assistant",
      activeLabel: t.nav.coachShort,
      a11yLabel: t.nav.aiCoach,
      icon: PRIMARY_NAV_ICONS.coach,
      isActive: pathname === "/dashboard/assistant",
      isCoach: true,
    },
    {
      id: "society",
      href: "/dashboard/community",
      activeLabel: t.nav.community,
      a11yLabel: t.nav.community,
      icon: PRIMARY_NAV_ICONS.society,
      isActive: pathname === "/dashboard/community",
      isCoach: false,
    },
  ];

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.y > 56 || info.velocity.y > 320) {
        closeSheet(true);
      }
    },
    [closeSheet]
  );

  const isExpanded = activeSheet !== null;
  const dockHiddenForKeyboard = isKeyboardOpen && !isExpanded;

  return {
    pathname,
    prefersReducedMotion,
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
    t,
    activeSheet,
    setActiveSheet,
    containerRef,
    cityTriggerRef,
    moreTriggerRef,
    familyTriggerRef,
    closeSheet,
    openSheet,
    roundedAqi,
    aqiDetail,
    stdName,
    bestWindow,
    ventAdvice,
    userInitials,
    currentFamilyStatus,
    activeFlags,
    isMoreRouteActive,
    primaryTabs,
    handleDragEnd,
    isExpanded,
    dockHiddenForKeyboard,
  };
}

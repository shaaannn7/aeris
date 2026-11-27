"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  AppLanguage,
  AQIStandard,
  CompletedImpactAction,
  DailyPlan,
  EnvironmentalSnapshot,
  LocationInfo,
  UserPreferences,
} from "@/types/environment";

export const INDIAN_CITY_PRESETS: LocationInfo[] = [
  {
    name: "New Delhi",
    region: "Delhi NCR",
    country: "India",
    countryCode: "IN",
    latitude: 28.6139,
    longitude: 77.209,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Jaipur",
    region: "Rajasthan",
    country: "India",
    countryCode: "IN",
    latitude: 26.9124,
    longitude: 75.7873,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Mumbai",
    region: "Maharashtra",
    country: "India",
    countryCode: "IN",
    latitude: 19.076,
    longitude: 72.8777,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Bengaluru",
    region: "Karnataka",
    country: "India",
    countryCode: "IN",
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Kolkata",
    region: "West Bengal",
    country: "India",
    countryCode: "IN",
    latitude: 22.5726,
    longitude: 88.3639,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Chennai",
    region: "Tamil Nadu",
    country: "India",
    countryCode: "IN",
    latitude: 13.0827,
    longitude: 80.2707,
    timezone: "Asia/Kolkata",
  },
];

export interface ToastItem {
  id: number;
  message: string;
  tone?: "success" | "info" | "error";
  actionLabel?: string;
  onAction?: () => void;
}

export interface AerisStoreContextType {
  location: LocationInfo;
  setLocation: (loc: LocationInfo) => void;
  aqiStandard: AQIStandard;
  setAqiStandard: (std: AQIStandard) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  user: UserPreferences;
  updateUserPreferences: (prefs: Partial<UserPreferences>) => void;
  snapshot: EnvironmentalSnapshot | null;
  setSnapshot: (snap: EnvironmentalSnapshot | null) => void;
  isLoadingEnvironment: boolean;
  setIsLoadingEnvironment: (v: boolean) => void;
  environmentError: string | null;
  dailyPlan: DailyPlan | null;
  setDailyPlan: (plan: DailyPlan | null) => void;
  togglePlanItemCompleted: (itemId: string) => void;
  completedImpactActions: CompletedImpactAction[];
  logImpactAction: (action: Omit<CompletedImpactAction, "id" | "completedAt">) => string;
  removeImpactAction: (id: string) => void;
  totalSavedKgCO2e: number;
  isDemoMode: boolean;
  refreshEnvironmentalData: (forceFresh?: boolean) => Promise<void>;
  toast: ToastItem | null;
  showToast: (
    message: string,
    opts?: { tone?: "success" | "info" | "error"; actionLabel?: string; onAction?: () => void }
  ) => void;
  dismissToast: () => void;
}

const DEFAULT_USER: UserPreferences = {
  name: "Arun Sharma",
  city: "New Delhi",
  latitude: 28.6139,
  longitude: 77.209,
  areaType: "residential",
  lifestyle: "Moderate",
  householdSize: 4,
  householdFocus: "Family with Children",
  ageGroups: ["Adults", "School-age Child"],
  healthFlags: ["young_child"],
  ventilationLevel: "Sealed / Low",
  cookingFuel: "LPG / Induction",
  hasPurifier: false,
  purifierRoomSizeSqm: 20,
  masksOwned: "N95 / FFP2",
  commuteType: "Metro / Train",
  commuteDistanceKm: 12,
  morningWalkHabit: true,
  morningWalkTime: "06:30",
  schoolRunTime: "07:45",
  budgetLevel: "low",
  language: "en",
  familyStatus: "Everyone home",
  societyCode: "",
  outdoorPreferences: ["Walking", "School Run"],
  environmentalPriorities: ["Family Protection", "Air Quality Protection", "Carbon Reduction"],
  preferredAQIStandard: "CPCB",
  isDemoUser: true,
};

const STORE_SCHEMA_VERSION = "aeris_v4_cpcb";

const AerisStoreContext = createContext<AerisStoreContextType | null>(null);

export function AerisStoreProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocationState] = useState<LocationInfo>(INDIAN_CITY_PRESETS[0]);
  const [aqiStandard, setAqiStandardState] = useState<AQIStandard>("CPCB");
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [user, setUserState] = useState<UserPreferences>(DEFAULT_USER);
  const [snapshot, setSnapshot] = useState<EnvironmentalSnapshot | null>(null);
  const [isLoadingEnvironment, setIsLoadingEnvironment] = useState<boolean>(false);
  const [environmentError, setEnvironmentError] = useState<string | null>(null);
  const [dailyPlan, setDailyPlanState] = useState<DailyPlan | null>(null);
  const [completedImpactActions, setCompletedImpactActions] = useState<CompletedImpactAction[]>([]);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDemoMode = true;

  const dismissToast = () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  };

  const showToast = (
    message: string,
    opts?: { tone?: "success" | "info" | "error"; actionLabel?: string; onAction?: () => void }
  ) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const id = Date.now();
    setToast({
      id,
      message,
      tone: opts?.tone || "info",
      actionLabel: opts?.actionLabel,
      onAction: opts?.onAction,
    });
    const duration = opts?.actionLabel ? 5000 : 3200;
    toastTimerRef.current = setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, duration);
  };

  useEffect(() => {
    try {
      const schemaVersion = localStorage.getItem("aeris_store_version");
      if (schemaVersion !== STORE_SCHEMA_VERSION) {
        // Migrate legacy pre-CPCB defaults cleanly to New Delhi + CPCB without trapping users on stale data
        localStorage.setItem("aeris_store_version", STORE_SCHEMA_VERSION);
        localStorage.setItem("aeris_aqi_standard", "CPCB");
        localStorage.removeItem("aeris_daily_plan");
      }

      const savedLoc = schemaVersion === STORE_SCHEMA_VERSION ? localStorage.getItem("aeris_location") : null;
      if (savedLoc) setLocationState(JSON.parse(savedLoc));

      const savedStd = localStorage.getItem("aeris_aqi_standard");
      if (savedStd === "CPCB" || savedStd === "US" || savedStd === "EU") {
        setAqiStandardState(savedStd);
      }

      const savedLang = localStorage.getItem("aeris_language");
      if (savedLang === "en" || savedLang === "hi") {
        setLanguageState(savedLang);
      }

      const savedUser = schemaVersion === STORE_SCHEMA_VERSION ? localStorage.getItem("aeris_user") : null;
      if (savedUser) setUserState({ ...DEFAULT_USER, ...JSON.parse(savedUser) });

      const savedPlan = localStorage.getItem("aeris_daily_plan");
      if (savedPlan) {
        const parsedPlan = JSON.parse(savedPlan);
        const isValidStructuredPlan =
          parsedPlan &&
          Array.isArray(parsedPlan.items) &&
          parsedPlan.items.length > 0 &&
          parsedPlan.items.every((it: any) => Boolean(it?.section && it?.activity));
        if (isValidStructuredPlan) {
          setDailyPlanState(parsedPlan);
        } else {
          localStorage.removeItem("aeris_daily_plan");
        }
      }

      const savedImpact = localStorage.getItem("aeris_impact_actions");
      if (savedImpact) {
        setCompletedImpactActions(JSON.parse(savedImpact));
      } else {
        const seedImpact: CompletedImpactAction[] = [
          {
            id: "seed-1",
            actionId: "act-transit-metro",
            title: "Commute via Metro / Rail instead of Solo Car",
            category: "Transportation",
            quantity: 15,
            unit: "km traveled",
            savedKgCO2e: 2.1,
            completedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
          },
          {
            id: "seed-2",
            actionId: "act-energy-ac-temp",
            title: "Set Air Conditioner to 24°C instead of 18°C",
            category: "Energy",
            quantity: 6,
            unit: "hours of cooling",
            savedKgCO2e: 2.94,
            completedAt: new Date(Date.now() - 86400000).toISOString(),
          },
        ];
        setCompletedImpactActions(seedImpact);
        localStorage.setItem("aeris_impact_actions", JSON.stringify(seedImpact));
      }
    } catch (e) {
      console.warn("Could not read localStorage for AERIS state", e);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const setLocation = (newLoc: LocationInfo) => {
    setLocationState(newLoc);
    // Clear previous city's daily plan so it regenerates for the newly selected station
    setDailyPlanState(null);
    try {
      localStorage.setItem("aeris_location", JSON.stringify(newLoc));
      localStorage.removeItem("aeris_daily_plan");
    } catch {}
    showToast(`Switched station to ${newLoc.name}`, { tone: "info" });
  };

  const setAqiStandard = (std: AQIStandard) => {
    setAqiStandardState(std);
    try {
      localStorage.setItem("aeris_aqi_standard", std);
    } catch {}
  };

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    updateUserPreferences({ language: lang });
    try {
      localStorage.setItem("aeris_language", lang);
    } catch {}
    showToast(lang === "hi" ? "भाषा हिंदी पर सेट की गई" : "Language set to English", {
      tone: "info",
    });
  };

  const updateUserPreferences = (prefs: Partial<UserPreferences>) => {
    const statusChanged =
      prefs.familyStatus !== undefined && prefs.familyStatus !== user.familyStatus;
    setUserState((prev) => {
      const updated = { ...prev, ...prefs };
      try {
        localStorage.setItem("aeris_user", JSON.stringify(updated));
        if (statusChanged) {
          localStorage.removeItem("aeris_daily_plan");
        }
      } catch {}
      return updated;
    });
    if (statusChanged && prefs.familyStatus) {
      setDailyPlanState(null);
      showToast(`Household status: ${prefs.familyStatus} — plan updated`, { tone: "info" });
    }
  };

  const setDailyPlan = (plan: DailyPlan | null) => {
    setDailyPlanState(plan);
    try {
      if (plan) {
        localStorage.setItem("aeris_daily_plan", JSON.stringify(plan));
      } else {
        localStorage.removeItem("aeris_daily_plan");
      }
    } catch {}
  };

  const togglePlanItemCompleted = (itemId: string) => {
    setDailyPlanState((prev) => {
      if (!prev) return prev;
      const updatedItems = prev.items.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      );
      const updatedPlan = { ...prev, items: updatedItems };
      try {
        localStorage.setItem("aeris_daily_plan", JSON.stringify(updatedPlan));
      } catch {}
      return updatedPlan;
    });
  };

  const removeImpactAction = (id: string) => {
    let removedEntry: CompletedImpactAction | undefined;
    setCompletedImpactActions((prev) => {
      removedEntry = prev.find((item) => item.id === id);
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem("aeris_impact_actions", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (removedEntry) {
      const snapshotEntry = removedEntry;
      showToast(`Removed “${snapshotEntry.title}”`, {
        tone: "info",
        actionLabel: "Undo",
        onAction: () => {
          setCompletedImpactActions((prev) => {
            const restored = [snapshotEntry, ...prev];
            try {
              localStorage.setItem("aeris_impact_actions", JSON.stringify(restored));
            } catch {}
            return restored;
          });
        },
      });
    }
  };

  const logImpactAction = (action: Omit<CompletedImpactAction, "id" | "completedAt">): string => {
    const newId = `impact-${Date.now()}`;
    const newEntry: CompletedImpactAction = {
      ...action,
      id: newId,
      completedAt: new Date().toISOString(),
    };
    setCompletedImpactActions((prev) => {
      const updated = [newEntry, ...prev];
      try {
        localStorage.setItem("aeris_impact_actions", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (typeof window !== "undefined" && user.societyCode) {
      fetch("/api/v1/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_choice",
          societyCode: user.societyCode,
          title: action.title,
          co2eKg: action.savedKgCO2e,
        }),
      }).catch(() => {});
    }
    showToast(`Logged +${action.savedKgCO2e} kg CO₂e avoided`, {
      tone: "success",
      actionLabel: "Undo",
      onAction: () => {
        setCompletedImpactActions((prev) => {
          const reverted = prev.filter((i) => i.id !== newId);
          try {
            localStorage.setItem("aeris_impact_actions", JSON.stringify(reverted));
          } catch {}
          return reverted;
        });
      },
    });
    return newId;
  };

  const totalSavedKgCO2e =
    Math.round(completedImpactActions.reduce((acc, curr) => acc + curr.savedKgCO2e, 0) * 100) / 100;

  const refreshEnvironmentalData = async (forceFresh: boolean = false) => {
    setIsLoadingEnvironment(true);
    setEnvironmentError(null);
    try {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
        standard: aqiStandard,
        cityName: location.name,
        ...(forceFresh ? { fresh: "true" } : {}),
      });
      const res = await fetch(`/api/v1/environment?${params.toString()}`);
      if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
      const data = await res.json();
      setSnapshot(data);
      if (forceFresh) {
        showToast(`Refreshed telemetry for ${location.name}`, { tone: "success" });
      }
    } catch (err: any) {
      console.error("Refresh environmental error:", err);
      setEnvironmentError(err.message || "Couldn't load atmospheric telemetry");
      if (forceFresh) {
        showToast("Couldn't refresh atmospheric telemetry", { tone: "error" });
      }
    } finally {
      setIsLoadingEnvironment(false);
    }
  };

  useEffect(() => {
    refreshEnvironmentalData(false);
  }, [location.latitude, location.longitude, aqiStandard]);

  return (
    <AerisStoreContext.Provider
      value={{
        location,
        setLocation,
        aqiStandard,
        setAqiStandard,
        language,
        setLanguage,
        user,
        updateUserPreferences,
        snapshot,
        setSnapshot,
        isLoadingEnvironment,
        setIsLoadingEnvironment,
        environmentError,
        dailyPlan,
        setDailyPlan,
        togglePlanItemCompleted,
        completedImpactActions,
        logImpactAction,
        removeImpactAction,
        totalSavedKgCO2e,
        isDemoMode,
        refreshEnvironmentalData,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AerisStoreContext.Provider>
  );
}

export function useAerisStore(): AerisStoreContextType {
  const context = useContext(AerisStoreContext);
  if (!context) {
    throw new Error("useAerisStore must be used within an AerisStoreProvider");
  }
  return context;
}

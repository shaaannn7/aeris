"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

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
  const userRef = useRef<UserPreferences>(DEFAULT_USER);
  const dailyPlanRef = useRef<DailyPlan | null>(null);
  const impactActionsRef = useRef<CompletedImpactAction[]>([]);
  const impactIdSeqRef = useRef(0);
  const envAbortRef = useRef<AbortController | null>(null);
  const envRequestSeqRef = useRef(0);
  const isDemoMode = true;

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (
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
    },
    []
  );

  useEffect(() => {
    try {
      const schemaVersion = localStorage.getItem("aeris_store_version");
      if (schemaVersion !== STORE_SCHEMA_VERSION) {
        // Migrate legacy pre-CPCB defaults cleanly to New Delhi + CPCB without trapping users on stale data
        writeStorage("aeris_store_version", STORE_SCHEMA_VERSION);
        writeStorage("aeris_aqi_standard", "CPCB");
        removeStorage("aeris_daily_plan");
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
      if (savedUser) {
        const mergedUser = { ...DEFAULT_USER, ...JSON.parse(savedUser) };
        userRef.current = mergedUser;
        setUserState(mergedUser);
      }

      const savedPlan = localStorage.getItem("aeris_daily_plan");
      if (savedPlan) {
        const parsedPlan = JSON.parse(savedPlan);
        const isValidStructuredPlan =
          parsedPlan &&
          Array.isArray(parsedPlan.items) &&
          parsedPlan.items.length > 0 &&
          parsedPlan.items.every((it: any) => Boolean(it?.section && it?.activity));
        if (isValidStructuredPlan) {
          dailyPlanRef.current = parsedPlan;
          setDailyPlanState(parsedPlan);
        } else {
          removeStorage("aeris_daily_plan");
        }
      }

      const savedImpact = localStorage.getItem("aeris_impact_actions");
      if (savedImpact) {
        const parsedImpact = JSON.parse(savedImpact);
        impactActionsRef.current = parsedImpact;
        setCompletedImpactActions(parsedImpact);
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
        impactActionsRef.current = seedImpact;
        setCompletedImpactActions(seedImpact);
        writeStorage("aeris_impact_actions", JSON.stringify(seedImpact));
      }
    } catch (e) {
      console.warn("Could not read localStorage for AERIS state", e);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      envAbortRef.current?.abort();
    };
  }, []);

  const setLocation = useCallback(
    (newLoc: LocationInfo) => {
      setLocationState(newLoc);
      // Clear previous city's daily plan so it regenerates for the newly selected station
      dailyPlanRef.current = null;
      setDailyPlanState(null);
      writeStorage("aeris_location", JSON.stringify(newLoc));
      removeStorage("aeris_daily_plan");
      showToast(`Switched station to ${newLoc.name}`, { tone: "info" });
    },
    [showToast]
  );

  const setAqiStandard = useCallback((std: AQIStandard) => {
    setAqiStandardState(std);
    writeStorage("aeris_aqi_standard", std);
  }, []);

  const updateUserPreferences = useCallback(
    (prefs: Partial<UserPreferences>) => {
      const prev = userRef.current;
      const statusChanged =
        prefs.familyStatus !== undefined && prefs.familyStatus !== prev.familyStatus;
      const updated = { ...prev, ...prefs };
      userRef.current = updated;
      setUserState(updated);
      writeStorage("aeris_user", JSON.stringify(updated));
      if (statusChanged) {
        removeStorage("aeris_daily_plan");
        dailyPlanRef.current = null;
        setDailyPlanState(null);
        if (prefs.familyStatus) {
          showToast(`Household status: ${prefs.familyStatus} — plan updated`, { tone: "info" });
        }
      }
    },
    [showToast]
  );

  const setLanguage = useCallback(
    (lang: AppLanguage) => {
      setLanguageState(lang);
      updateUserPreferences({ language: lang });
      writeStorage("aeris_language", lang);
      showToast(lang === "hi" ? "भाषा हिंदी पर सेट की गई" : "Language set to English", {
        tone: "info",
      });
    },
    [showToast, updateUserPreferences]
  );

  const setDailyPlan = useCallback((plan: DailyPlan | null) => {
    dailyPlanRef.current = plan;
    setDailyPlanState(plan);
    if (plan) {
      writeStorage("aeris_daily_plan", JSON.stringify(plan));
    } else {
      removeStorage("aeris_daily_plan");
    }
  }, []);

  const togglePlanItemCompleted = useCallback((itemId: string) => {
    const prev = dailyPlanRef.current;
    if (!prev) return;
    const updatedItems = prev.items.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    const updatedPlan = { ...prev, items: updatedItems };
    dailyPlanRef.current = updatedPlan;
    setDailyPlanState(updatedPlan);
    writeStorage("aeris_daily_plan", JSON.stringify(updatedPlan));
  }, []);

  const commitImpactActions = useCallback((next: CompletedImpactAction[]) => {
    impactActionsRef.current = next;
    setCompletedImpactActions(next);
    writeStorage("aeris_impact_actions", JSON.stringify(next));
  }, []);

  const removeImpactAction = useCallback(
    (id: string) => {
      const target = impactActionsRef.current.find((item) => item.id === id);
      if (!target) return;
      commitImpactActions(impactActionsRef.current.filter((item) => item.id !== id));
      showToast(`Removed “${target.title}”`, {
        tone: "info",
        actionLabel: "Undo",
        onAction: () => {
          commitImpactActions([
            target,
            ...impactActionsRef.current.filter((item) => item.id !== target.id),
          ]);
        },
      });
    },
    [commitImpactActions, showToast]
  );

  const logImpactAction = useCallback(
    (action: Omit<CompletedImpactAction, "id" | "completedAt">): string => {
      const newId = `impact-${Date.now()}-${++impactIdSeqRef.current}`;
      const newEntry: CompletedImpactAction = {
        ...action,
        id: newId,
        completedAt: new Date().toISOString(),
      };
      commitImpactActions([newEntry, ...impactActionsRef.current]);
      const societyCode = userRef.current.societyCode;
      if (typeof window !== "undefined" && societyCode) {
        fetch("/api/v1/community", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "log_choice",
            societyCode,
            title: action.title,
            co2eKg: action.savedKgCO2e,
          }),
        }).catch(() => {});
      }
      showToast(`Logged +${action.savedKgCO2e} kg CO₂e avoided`, {
        tone: "success",
        actionLabel: "Undo",
        onAction: () => {
          commitImpactActions(impactActionsRef.current.filter((item) => item.id !== newId));
        },
      });
      return newId;
    },
    [commitImpactActions, showToast]
  );

  const totalSavedKgCO2e = useMemo(
    () =>
      Math.round(completedImpactActions.reduce((acc, curr) => acc + curr.savedKgCO2e, 0) * 100) /
      100,
    [completedImpactActions]
  );

  const refreshEnvironmentalData = useCallback(
    async (forceFresh: boolean = false) => {
      envAbortRef.current?.abort();
      const controller = new AbortController();
      envAbortRef.current = controller;
      const requestId = ++envRequestSeqRef.current;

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
        const res = await fetch(`/api/v1/environment?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
        const data = await res.json();
        if (requestId !== envRequestSeqRef.current) return;
        setSnapshot(data);
        if (forceFresh) {
          showToast(`Refreshed telemetry for ${location.name}`, { tone: "success" });
        }
      } catch (err: any) {
        if (err?.name === "AbortError" || requestId !== envRequestSeqRef.current) return;
        console.error("Refresh environmental error:", err);
        setEnvironmentError(err.message || "Couldn't load atmospheric telemetry");
        if (forceFresh) {
          showToast("Couldn't refresh atmospheric telemetry", { tone: "error" });
        }
      } finally {
        if (requestId === envRequestSeqRef.current) {
          setIsLoadingEnvironment(false);
        }
      }
    },
    [location.latitude, location.longitude, location.name, aqiStandard, showToast]
  );

  useEffect(() => {
    refreshEnvironmentalData(false);
  }, [refreshEnvironmentalData]);

  const contextValue = useMemo<AerisStoreContextType>(
    () => ({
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
    }),
    [
      location,
      setLocation,
      aqiStandard,
      setAqiStandard,
      language,
      setLanguage,
      user,
      updateUserPreferences,
      snapshot,
      isLoadingEnvironment,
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
    ]
  );

  return (
    <AerisStoreContext.Provider value={contextValue}>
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

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Save, Sparkles } from "lucide-react";
import { INDIAN_CITY_PRESETS, useAerisStore } from "@/lib/store/aeris-store";
import {
  AQIStandard,
  AppLanguage,
  AreaType,
  BudgetLevel,
  HealthFlag,
  HomeVentilationLevel,
  MaskType,
  UserPreferences,
} from "@/types/environment";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

const HEALTH_FLAG_OPTIONS: Array<{ id: HealthFlag; label: string }> = [
  { id: "asthma_copd", label: "Asthma / COPD" },
  { id: "heart_condition", label: "Heart condition" },
  { id: "pregnancy", label: "Pregnancy" },
  { id: "elderly", label: "Elderly (60+)" },
  { id: "young_child", label: "Young child (<12)" },
];

export default function SettingsPage() {
  const {
    user,
    updateUserPreferences,
    location,
    setLocation,
    aqiStandard,
    setAqiStandard,
    language,
    setLanguage,
    showToast,
  } = useAerisStore();

  const [name, setName] = useState(user.name);
  const [householdSize, setHouseholdSize] = useState(user.householdSize);
  const [areaType, setAreaType] = useState<AreaType>(user.areaType || "residential");
  const [healthFlags, setHealthFlags] = useState<HealthFlag[]>(user.healthFlags || []);
  const [ventilationLevel, setVentilationLevel] = useState<HomeVentilationLevel>(
    user.ventilationLevel || "Moderate Windows"
  );
  const [cookingFuel, setCookingFuel] = useState<NonNullable<UserPreferences["cookingFuel"]>>(
    user.cookingFuel || "LPG / Induction"
  );
  const [hasPurifier, setHasPurifier] = useState<boolean>(user.hasPurifier ?? false);
  const [roomSqm, setRoomSqm] = useState<number>(user.purifierRoomSizeSqm ?? 18);
  const [masksOwned, setMasksOwned] = useState<MaskType>(user.masksOwned || "N95 / FFP2");
  const [commuteType, setCommuteType] = useState<UserPreferences["commuteType"]>(user.commuteType);
  const [commuteDistanceKm, setCommuteDistanceKm] = useState<number>(user.commuteDistanceKm ?? 12);
  const [morningWalkTime, setMorningWalkTime] = useState<string>(
    user.morningWalkTime || "06:30 AM"
  );
  const [schoolRunTime, setSchoolRunTime] = useState<string>(user.schoolRunTime || "07:45 AM");
  const [budgetLevel, setBudgetLevel] = useState<BudgetLevel>(user.budgetLevel || "medium");
  const [societyCode, setSocietyCode] = useState<string>(user.societyCode || "DELHI-VASANT-RWA");

  const toggleFlag = (flag: HealthFlag) => {
    setHealthFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserPreferences({
      name: name.trim() || "Family",
      householdSize,
      areaType,
      healthFlags,
      ventilationLevel,
      cookingFuel,
      hasPurifier,
      purifierRoomSizeSqm: roomSqm,
      masksOwned,
      commuteType,
      commuteDistanceKm,
      morningWalkTime,
      schoolRunTime,
      budgetLevel,
      societyCode: societyCode.trim().toUpperCase() || "DELHI-VASANT-RWA",
    });
    showToast("Household profile & clean-air preferences updated.", { tone: "success" });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">Personalization</span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Profile &amp; Preferences
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Every recommendation and calculation across AERIS adapts live to these household
            details.
          </p>
        </div>

        <Link
          href="/onboarding"
          className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-xs font-semibold text-accent self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Run 4-step wizard</span>
        </Link>
      </div>

      <form onSubmit={handleSave} className="atmosphere-card rounded-3xl p-5 sm:p-7 space-y-6">
        {/* City & Scale & Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="pref-city"
              className="text-xs font-medium text-foreground-secondary block"
            >
              City
            </label>
            <select
              id="pref-city"
              value={location.name}
              onChange={(e) => {
                const chosen = INDIAN_CITY_PRESETS.find((c) => c.name === e.target.value);
                if (chosen) setLocation(chosen);
              }}
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              {INDIAN_CITY_PRESETS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground-secondary block">
              AQI Standard &amp; Language
            </span>
            <div className="flex flex-wrap gap-2">
              {(["CPCB", "US", "EU"] as AQIStandard[]).map((std) => (
                <button
                  key={std}
                  type="button"
                  onClick={() => setAqiStandard(std)}
                  className={`px-3 min-h-[44px] rounded-xl text-xs font-semibold border ${
                    aqiStandard === std
                      ? "bg-accent/15 border-accent/45 text-accent"
                      : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                  }`}
                >
                  {std}
                </button>
              ))}
              {(["en", "hi"] as AppLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-3 min-h-[44px] rounded-xl text-xs font-semibold border ${
                    language === lang
                      ? "bg-accent text-background border-accent"
                      : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                  }`}
                >
                  {lang === "en" ? "EN" : "हिंदी"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Name, Household, Area */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="pref-name"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Family / User Name
            </label>
            <input
              id="pref-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="pref-size"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Members ({householdSize})
            </label>
            <input
              id="pref-size"
              type="number"
              min={1}
              max={15}
              value={householdSize}
              onChange={(e) => setHouseholdSize(Number(e.target.value) || 1)}
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="pref-area"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Area Type
            </label>
            <select
              id="pref-area"
              value={areaType}
              onChange={(e) => setAreaType(e.target.value as AreaType)}
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              <option value="near main road">Near main road</option>
              <option value="residential">Residential</option>
              <option value="near industry">Near industry</option>
            </select>
          </div>
        </div>

        {/* Health flags */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-foreground-secondary block">
            Household Health Sensitivity Flags
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {HEALTH_FLAG_OPTIONS.map((item) => {
              const active = healthFlags.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleFlag(item.id)}
                  className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border flex items-center justify-between ${
                    active
                      ? "bg-amber-300/15 border-amber-300/45 text-amber-200 font-semibold"
                      : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Home & Gear */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="pref-vent"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Ventilation
            </label>
            <select
              id="pref-vent"
              value={ventilationLevel}
              onChange={(e) => setVentilationLevel(e.target.value as HomeVentilationLevel)}
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              <option value="Sealed / Low">Sealed / Low</option>
              <option value="Moderate Windows">Moderate Windows</option>
              <option value="Open Cross-Breeze">Open Cross-Breeze</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pref-fuel"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Cooking Fuel
            </label>
            <select
              id="pref-fuel"
              value={cookingFuel}
              onChange={(e) =>
                setCookingFuel(e.target.value as NonNullable<UserPreferences["cookingFuel"]>)
              }
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              <option value="LPG / Induction">LPG / Induction</option>
              <option value="Solid Fuel / Wood">Solid Fuel / Wood</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pref-masks"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Masks Owned
            </label>
            <select
              id="pref-masks"
              value={masksOwned}
              onChange={(e) => setMasksOwned(e.target.value as MaskType)}
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              <option value="None">None</option>
              <option value="Cloth / Surgical">Cloth / Surgical</option>
              <option value="N95 / FFP2">N95 / FFP2</option>
              <option value="N95 Kids + Adult">N95 Kids + Adult</option>
            </select>
          </div>
        </div>

        {/* Purifier + Room Size + Budget */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground-secondary block">
              HEPA Purifier
            </span>
            <button
              type="button"
              onClick={() => setHasPurifier((p) => !p)}
              className={`w-full min-h-[44px] rounded-2xl text-xs font-semibold border ${
                hasPurifier
                  ? "bg-accent/15 border-accent/45 text-accent"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {hasPurifier ? "Purifier Owned ✓" : "No Purifier"}
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pref-room"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Room Size (m²): {roomSqm} m²
            </label>
            <input
              id="pref-room"
              type="range"
              min={8}
              max={45}
              value={roomSqm}
              onChange={(e) => setRoomSqm(Number(e.target.value))}
              className="w-full accent-accent min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pref-budget"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Clean-Air Budget
            </label>
            <select
              id="pref-budget"
              value={budgetLevel}
              onChange={(e) => setBudgetLevel(e.target.value as BudgetLevel)}
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              <option value="low">Low / Zero-Cost</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        {/* Commute, Walk, School, Society */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="pref-commute"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Commute
            </label>
            <select
              id="pref-commute"
              value={commuteType}
              onChange={(e) => setCommuteType(e.target.value as UserPreferences["commuteType"])}
              className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
            >
              <option value="Two-Wheeler">Two-Wheeler</option>
              <option value="Car / Cab">Car / Cab</option>
              <option value="Metro / Train">Metro / Train</option>
              <option value="Bus">Bus</option>
              <option value="Walking / Cycling">Walking / Cycling</option>
              <option value="Remote Work">Remote Work</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="pref-dist"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Distance (km/day)
            </label>
            <input
              id="pref-dist"
              type="number"
              min={1}
              max={100}
              value={commuteDistanceKm}
              onChange={(e) => setCommuteDistanceKm(Number(e.target.value) || 5)}
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="pref-walk"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Walk / School Run
            </label>
            <input
              id="pref-walk"
              type="text"
              value={`${morningWalkTime} / ${schoolRunTime}`}
              onChange={(e) => {
                const parts = e.target.value.split("/").map((s) => s.trim());
                setMorningWalkTime(parts[0] || "06:30 AM");
                if (parts[1]) setSchoolRunTime(parts[1]);
              }}
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="pref-rwa"
              className="text-xs font-medium text-foreground-secondary block"
            >
              Society RWA Code
            </label>
            <input
              id="pref-rwa"
              type="text"
              value={societyCode}
              onChange={(e) => setSocietyCode(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            {...liquidPointerProps}
            className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-6 min-h-[46px] rounded-full text-sm font-semibold"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}

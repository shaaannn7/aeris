"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LocateFixed,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Wind,
} from "lucide-react";
import { INDIAN_CITY_PRESETS, useAerisStore } from "@/lib/store/aeris-store";
import {
  AppLanguage,
  AreaType,
  BudgetLevel,
  HealthFlag,
  HomeVentilationLevel,
  LocationInfo,
  MaskType,
  UserPreferences,
} from "@/types/environment";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

const HEALTH_FLAG_OPTIONS: Array<{ id: HealthFlag; label: string }> = [
  { id: "asthma_copd", label: "Asthma / COPD" },
  { id: "heart_condition", label: "Heart condition" },
  { id: "pregnancy", label: "Pregnancy" },
  { id: "elderly", label: "Elderly (60+)" },
  { id: "young_child", label: "Young child (<12)" },
];

const AGE_GROUP_OPTIONS = ["Infants & Kids (<12)", "Teens & Adults", "Seniors (60+)"];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, updateUserPreferences, setLocation, language, setLanguage, showToast } =
    useAerisStore();

  const [step, setStep] = useState<number>(1);
  const [cityQuery, setCityQuery] = useState("");
  const [geoResults, setGeoResults] = useState<LocationInfo[]>([]);
  const [isLocating, setIsLocating] = useState(false);

  const [selectedLoc, setSelectedLoc] = useState<LocationInfo>({
    name: user.city || "New Delhi",
    country: "India",
    latitude: user.latitude || 28.6139,
    longitude: user.longitude || 77.209,
  });
  const [areaType, setAreaType] = useState<AreaType>(user.areaType || "residential");

  const [name, setName] = useState(user.name || "Arun Sharma");
  const [householdSize, setHouseholdSize] = useState<number>(user.householdSize || 4);
  const [ageGroups, setAgeGroups] = useState<string[]>(
    user.ageGroups || ["Infants & Kids (<12)", "Teens & Adults"]
  );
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

  const [commuteType, setCommuteType] = useState<UserPreferences["commuteType"]>(
    user.commuteType || "Two-Wheeler"
  );
  const [commuteDistanceKm, setCommuteDistanceKm] = useState<number>(user.commuteDistanceKm ?? 12);
  const [morningWalkHabit, setMorningWalkHabit] = useState<boolean>(user.morningWalkHabit ?? true);
  const [morningWalkTime, setMorningWalkTime] = useState<string>(user.morningWalkTime || "06:30 AM");
  const [schoolRunTime, setSchoolRunTime] = useState<string>(user.schoolRunTime || "07:45 AM");
  const [budgetLevel, setBudgetLevel] = useState<BudgetLevel>(user.budgetLevel || "medium");
  const [societyCode, setSocietyCode] = useState<string>(
    user.societyCode || "DELHI-VASANT-RWA"
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleAutoDetectLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is unavailable on this browser. Choose a city manually.", {
        tone: "info",
      });
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearest = INDIAN_CITY_PRESETS[0];
        let bestDist = Number.POSITIVE_INFINITY;
        for (const c of INDIAN_CITY_PRESETS) {
          const d = Math.hypot(c.latitude - latitude, c.longitude - longitude);
          if (d < bestDist) {
            bestDist = d;
            nearest = c;
          }
        }
        const detected: LocationInfo =
          bestDist < 1.2
            ? { ...nearest, latitude, longitude }
            : { name: "Your Neighbourhood", country: "India", latitude, longitude };
        setSelectedLoc(detected);
        setIsLocating(false);
        showToast(`Location detected near ${detected.name}.`, { tone: "success" });
      },
      () => {
        setIsLocating(false);
        showToast("Location permission denied — pick or search your city manually.", {
          tone: "info",
        });
      },
      { timeout: 6000 }
    );
  };

  const handleSearchCity = async () => {
    if (cityQuery.trim().length < 2) return;
    try {
      const res = await fetch(
        `/api/v1/geocoding?name=${encodeURIComponent(cityQuery.trim())}&count=5`
      );
      if (res.ok) {
        const data = await res.json();
        setGeoResults(data.results || []);
      }
    } catch {
      // Fallback safely
    }
  };

  const toggleHealthFlag = (flag: HealthFlag) => {
    setHealthFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
    );
  };

  const toggleAgeGroup = (grp: string) => {
    setAgeGroups((prev) =>
      prev.includes(grp) ? prev.filter((g) => g !== grp) : [...prev, grp]
    );
  };

  const handleSaveAndContinue = async (skip = false) => {
    setIsSaving(true);
    try {
      const derivedFocus: UserPreferences["householdFocus"] = healthFlags.includes("young_child")
        ? "Family with Children"
        : healthFlags.includes("asthma_copd") || healthFlags.includes("elderly")
        ? "Seniors & Respiratory Care"
        : user.householdFocus || "Family with Children";

      const payload: Partial<UserPreferences> = {
        name: name.trim() || "Family",
        city: selectedLoc.name,
        latitude: selectedLoc.latitude,
        longitude: selectedLoc.longitude,
        areaType,
        householdSize,
        householdFocus: derivedFocus,
        ageGroups,
        healthFlags,
        ventilationLevel,
        cookingFuel,
        hasPurifier,
        purifierRoomSizeSqm: roomSqm,
        masksOwned,
        commuteType,
        commuteDistanceKm,
        morningWalkHabit,
        morningWalkTime,
        schoolRunTime,
        budgetLevel,
        language,
        societyCode: societyCode.trim().toUpperCase() || "DELHI-VASANT-RWA",
        preferredAQIStandard: "CPCB",
        isDemoUser: false,
      };

      setLocation(selectedLoc);
      updateUserPreferences(payload);

      if (isSupabaseConfigured && supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session?.user) {
          await supabase.auth.updateUser({
            data: { aeris_profile: payload },
          });
        }
      }

      showToast(
        skip ? "Using defaults — customize anytime in Preferences." : "Family smog profile saved!",
        { tone: "success" }
      );
      router.push("/dashboard/daily-plan");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground px-4 py-8 sm:py-12">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Top Bar: Brand + Language + Skip */}
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="w-8 h-8 rounded-full bg-accent/15 border border-accent/35 flex items-center justify-center text-accent">
              <Wind className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>AERIS</span>
          </Link>

          <div className="flex items-center gap-2">
            <div role="group" aria-label="Language" className="lg-glass-dock p-0.5 rounded-full flex">
              {(["en", "hi"] as AppLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-3 min-h-[36px] rounded-full text-xs font-semibold ${
                    language === lang ? "bg-accent text-background" : "text-foreground-secondary"
                  }`}
                >
                  {lang === "en" ? "EN" : "हिंदी"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleSaveAndContinue(true)}
              className="text-xs font-medium text-foreground-secondary hover:text-accent px-3 min-h-[44px]"
            >
              Skip for now &rarr;
            </button>
          </div>
        </div>

        {/* Heading & Step Progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-accent font-semibold">
            <span>Step {step} of 4</span>
            <span>Skippable • Saved locally</span>
          </div>
          <div className="grid grid-cols-4 gap-2" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`h-1.5 rounded-full transition-colors ${
                  n <= step ? "bg-accent" : "bg-white/[0.1]"
                }`}
              />
            ))}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground pt-1">
            Shape AERIS around your{" "}
            <span className="font-serif italic font-normal text-accent">family&apos;s air</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Used strictly to calculate safe outdoor windows, indoor purifier/DIY CADR sizing, and
            commute exposure impact.
          </p>
        </div>

        {/* Main Card */}
        <div className="atmosphere-card rounded-3xl p-5 sm:p-7 space-y-6">
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-foreground">1. Where do you live?</h2>
                <button
                  type="button"
                  onClick={handleAutoDetectLocation}
                  disabled={isLocating}
                  className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-full text-xs font-semibold text-accent"
                >
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isLocating ? "Detecting..." : "Auto-detect city"}</span>
                </button>
              </div>

              {/* Manual search */}
              <div className="flex gap-2">
                <label htmlFor="city-search" className="sr-only">
                  Search city name
                </label>
                <input
                  id="city-search"
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearchCity()}
                  placeholder="Search any Indian city (e.g. Gurugram, Lucknow)..."
                  className="flex-1 min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
                <button
                  type="button"
                  onClick={handleSearchCity}
                  aria-label="Search city"
                  className="min-h-[44px] px-4 rounded-2xl bg-white/[0.06] border border-white/[0.1] text-foreground hover:text-accent"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {geoResults.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {geoResults.map((g, i) => (
                    <button
                      key={`${g.name}-${i}`}
                      type="button"
                      onClick={() => setSelectedLoc(g)}
                      className={`min-h-[44px] px-3.5 rounded-2xl border text-left text-xs flex items-center justify-between ${
                        selectedLoc.name === g.name
                          ? "bg-accent/15 border-accent text-foreground font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                      }`}
                    >
                      <span>
                        {g.name}
                        {g.region ? `, ${g.region}` : ""}
                      </span>
                      <MapPin className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Indian presets */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Selected: <strong className="text-accent">{selectedLoc.name}</strong> — or tap a city
                </span>
                <div className="flex flex-wrap gap-2">
                  {INDIAN_CITY_PRESETS.slice(0, 6).map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedLoc(c)}
                      className={`px-3.5 min-h-[44px] rounded-full text-xs font-medium border ${
                        selectedLoc.name === c.name
                          ? "bg-accent/15 border-accent/40 text-accent font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Area Type */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Immediate Neighbourhood Type
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "near main road", label: "Near Main Road" },
                      { id: "residential", label: "Residential Colony / RWA" },
                      { id: "near industry", label: "Near Industry / Construction" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAreaType(opt.id)}
                      className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                        areaType === opt.id
                          ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-foreground">
                2. Household members &amp; health sensitivity
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="fam-name" className="text-xs font-medium text-foreground-secondary">
                    Your Name / Family Label
                  </label>
                  <input
                    id="fam-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="fam-size" className="text-xs font-medium text-foreground-secondary">
                    People living at home ({householdSize})
                  </label>
                  <input
                    id="fam-size"
                    type="range"
                    min={1}
                    max={10}
                    value={householdSize}
                    onChange={(e) => setHouseholdSize(Number(e.target.value))}
                    className="w-full accent-accent min-h-[44px]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Age groups at home
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {AGE_GROUP_OPTIONS.map((grp) => {
                    const active = ageGroups.includes(grp);
                    return (
                      <button
                        key={grp}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleAgeGroup(grp)}
                        className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border flex items-center justify-between ${
                          active
                            ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                            : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                        }`}
                      >
                        <span>{grp}</span>
                        {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Extra sensitivity flags (optional — tightens safety thresholds)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HEALTH_FLAG_OPTIONS.map((item) => {
                    const active = healthFlags.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleHealthFlag(item.id)}
                        className={`min-h-[44px] px-3.5 rounded-2xl text-xs font-medium border flex items-center justify-between ${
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
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-foreground">
                3. Home setup &amp; protective gear
              </h2>

              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Window sealing &amp; ventilation
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(["Sealed / Low", "Moderate Windows", "Open Cross-Breeze"] as HomeVentilationLevel[]).map(
                    (v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVentilationLevel(v)}
                        className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                          ventilationLevel === v
                            ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                            : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                        }`}
                      >
                        {v}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Primary cooking fuel
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(["LPG / Induction", "Solid Fuel / Wood", "Other"] as const).map((fuel) => (
                    <button
                      key={fuel}
                      type="button"
                      onClick={() => setCookingFuel(fuel)}
                      className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                        cookingFuel === fuel
                          ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                      }`}
                    >
                      {fuel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-medium text-foreground-secondary block">
                    HEPA air purifier at home?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { val: true, label: "Yes" },
                      { val: false, label: "No purifier" },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setHasPurifier(opt.val)}
                        className={`min-h-[44px] rounded-2xl text-xs font-medium border ${
                          hasPurifier === opt.val
                            ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                            : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="room-sqm" className="text-xs font-medium text-foreground-secondary">
                    Main bedroom size: <strong>{roomSqm} m²</strong> (~{Math.round(roomSqm * 10.764)}{" "}
                    sq ft)
                  </label>
                  <input
                    id="room-sqm"
                    type="range"
                    min={8}
                    max={45}
                    value={roomSqm}
                    onChange={(e) => setRoomSqm(Number(e.target.value))}
                    className="w-full accent-accent min-h-[44px]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Masks available at home
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(["None", "Cloth / Surgical", "N95 / FFP2", "N95 Kids + Adult"] as MaskType[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMasksOwned(m)}
                        className={`min-h-[44px] px-2.5 rounded-2xl text-xs font-medium border ${
                          masksOwned === m
                            ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                            : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                        }`}
                      >
                        {m}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-foreground">
                4. Daily routine, commute &amp; budget
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="commute-sel" className="text-xs font-medium text-foreground-secondary block">
                    Usual Commute Mode
                  </label>
                  <select
                    id="commute-sel"
                    value={commuteType}
                    onChange={(e) =>
                      setCommuteType(e.target.value as UserPreferences["commuteType"])
                    }
                    className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
                  >
                    <option value="Two-Wheeler">Two-Wheeler (Scooter / Bike)</option>
                    <option value="Car / Cab">Car / Cab</option>
                    <option value="Metro / Train">Metro / Train</option>
                    <option value="Bus">City Bus</option>
                    <option value="Walking / Cycling">Walking / Cycling</option>
                    <option value="Remote Work">Work from Home</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="commute-km" className="text-xs font-medium text-foreground-secondary block">
                    Daily round-trip distance: <strong>{commuteDistanceKm} km</strong>
                  </label>
                  <input
                    id="commute-km"
                    type="range"
                    min={2}
                    max={60}
                    value={commuteDistanceKm}
                    onChange={(e) => setCommuteDistanceKm(Number(e.target.value))}
                    className="w-full accent-accent min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground-secondary block">
                    Morning walk/exercise?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { val: true, label: "Yes" },
                      { val: false, label: "No" },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setMorningWalkHabit(opt.val)}
                        className={`min-h-[44px] rounded-2xl text-xs font-medium border ${
                          morningWalkHabit === opt.val
                            ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                            : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="walk-time" className="text-xs font-medium text-foreground-secondary block">
                    Usual walk time
                  </label>
                  <input
                    id="walk-time"
                    type="text"
                    value={morningWalkTime}
                    onChange={(e) => setMorningWalkTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3 text-sm text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="school-time" className="text-xs font-medium text-foreground-secondary block">
                    School-run time
                  </label>
                  <input
                    id="school-time"
                    type="text"
                    value={schoolRunTime}
                    onChange={(e) => setSchoolRunTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Indoor clean-air budget preference
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "low", label: "Low / Zero-Cost" },
                      { id: "medium", label: "Medium" },
                      { id: "high", label: "High / Full HEPA" },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBudgetLevel(b.id)}
                      className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                        budgetLevel === b.id
                          ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-society" className="text-xs font-medium text-foreground-secondary block">
                  Housing society / RWA code (optional)
                </label>
                <input
                  id="onb-society"
                  type="text"
                  value={societyCode}
                  onChange={(e) => setSocietyCode(e.target.value)}
                  className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
                />
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-xs font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
            ) : (
              <span />
            )}

            {step < 4 ? (
              <button
                type="button"
                {...liquidPointerProps}
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-6 min-h-[46px] rounded-full text-sm font-semibold"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                {...liquidPointerProps}
                onClick={() => handleSaveAndContinue(false)}
                className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-6 min-h-[46px] rounded-full text-sm font-semibold disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{isSaving ? "Saving..." : "Build my family's plan"}</span>
              </button>
            )}
          </div>
        </div>

        <p className="text-[11px] text-foreground-muted text-center flex items-center justify-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Environmental wellness guidance only — not medical advice.</span>
        </p>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { INDIAN_CITY_PRESETS, useAerisStore } from "@/lib/store/aeris-store";
import {
  AreaType,
  BudgetLevel,
  HealthFlag,
  HomeVentilationLevel,
  LocationInfo,
  MaskType,
  UserPreferences,
} from "@/types/environment";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { TOTAL_ONBOARDING_STEPS } from "@/config/onboarding";
import { OnboardingStepper } from "@/components/onboarding/OnboardingStepper";
import { StepLocation } from "@/components/onboarding/StepLocation";
import { StepHousehold } from "@/components/onboarding/StepHousehold";
import { StepHomeSetup } from "@/components/onboarding/StepHomeSetup";
import { StepRoutine } from "@/components/onboarding/StepRoutine";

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
  const [morningWalkTime, setMorningWalkTime] = useState<string>(
    user.morningWalkTime || "06:30 AM"
  );
  const [schoolRunTime, setSchoolRunTime] = useState<string>(user.schoolRunTime || "07:45 AM");
  const [budgetLevel, setBudgetLevel] = useState<BudgetLevel>(user.budgetLevel || "medium");
  const [societyCode, setSocietyCode] = useState<string>(user.societyCode || "DELHI-VASANT-RWA");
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
    setAgeGroups((prev) => (prev.includes(grp) ? prev.filter((g) => g !== grp) : [...prev, grp]));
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
    <OnboardingStepper
      step={step}
      language={language}
      isSaving={isSaving}
      onSetLanguage={setLanguage}
      onSkip={() => handleSaveAndContinue(true)}
      onBack={() => setStep((s) => Math.max(1, s - 1))}
      onNext={() => setStep((s) => Math.min(TOTAL_ONBOARDING_STEPS, s + 1))}
      onFinish={() => handleSaveAndContinue(false)}
    >
      {step === 1 && (
        <StepLocation
          cityQuery={cityQuery}
          geoResults={geoResults}
          isLocating={isLocating}
          selectedLoc={selectedLoc}
          areaType={areaType}
          onCityQueryChange={setCityQuery}
          onAutoDetectLocation={handleAutoDetectLocation}
          onSearchCity={handleSearchCity}
          onSelectLocation={setSelectedLoc}
          onSelectAreaType={setAreaType}
        />
      )}

      {step === 2 && (
        <StepHousehold
          name={name}
          householdSize={householdSize}
          ageGroups={ageGroups}
          healthFlags={healthFlags}
          onNameChange={setName}
          onHouseholdSizeChange={setHouseholdSize}
          onToggleAgeGroup={toggleAgeGroup}
          onToggleHealthFlag={toggleHealthFlag}
        />
      )}

      {step === 3 && (
        <StepHomeSetup
          ventilationLevel={ventilationLevel}
          cookingFuel={cookingFuel}
          hasPurifier={hasPurifier}
          roomSqm={roomSqm}
          masksOwned={masksOwned}
          onVentilationChange={setVentilationLevel}
          onCookingFuelChange={setCookingFuel}
          onHasPurifierChange={setHasPurifier}
          onRoomSqmChange={setRoomSqm}
          onMasksOwnedChange={setMasksOwned}
        />
      )}

      {step === 4 && (
        <StepRoutine
          commuteType={commuteType}
          commuteDistanceKm={commuteDistanceKm}
          morningWalkHabit={morningWalkHabit}
          morningWalkTime={morningWalkTime}
          schoolRunTime={schoolRunTime}
          budgetLevel={budgetLevel}
          societyCode={societyCode}
          onCommuteTypeChange={setCommuteType}
          onCommuteDistanceChange={setCommuteDistanceKm}
          onMorningWalkHabitChange={setMorningWalkHabit}
          onMorningWalkTimeChange={setMorningWalkTime}
          onSchoolRunTimeChange={setSchoolRunTime}
          onBudgetLevelChange={setBudgetLevel}
          onSocietyCodeChange={setSocietyCode}
        />
      )}
    </OnboardingStepper>
  );
}

import {
  AQIStandard,
  DailyPlan,
  DailyPlanItem,
  EnvironmentalSnapshot,
  HourlyForecastItem,
  UserPreferences,
} from "@/types/environment";
import { getAQIDetail } from "../environment/aqi-standards";
import { getBestWindow, getSlotAqi } from "../environment/outdoor-window-engine";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "../environment/cpcb-aqi";
import {
  EMISSION_FACTORS,
  NO_HOUSEPLANT_PURIFIER_NOTE,
  calculateCommuteSavings,
  calculateExposureComparison,
  calculatePurifierSizing,
} from "../calculators/impact-calculators";

function getPeakMorningPm25(hourly: HourlyForecastItem[], fallbackPm25: number): number {
  const morningSlots = hourly.filter((h) => {
    const hr = new Date(h.time).getHours();
    return hr >= 5 && hr <= 9;
  });
  if (morningSlots.length > 0) {
    return Math.max(...morningSlots.map((s) => s.pm2_5));
  }
  return Math.max(fallbackPm25 * 1.15, fallbackPm25);
}

function getWindowAvgPm25(
  hourly: HourlyForecastItem[],
  startIndex: number,
  endIndex: number,
  fallbackPm25: number
): number {
  const slice = hourly.slice(startIndex, endIndex + 1);
  if (slice.length === 0) return fallbackPm25;
  const total = slice.reduce((acc, s) => acc + s.pm2_5, 0);
  return Math.round((total / slice.length) * 10) / 10;
}

export function generateDailyPlan(
  snapshot: EnvironmentalSnapshot,
  partialUser: Partial<UserPreferences>,
  standard: AQIStandard = snapshot.aqiStandard || "CPCB"
): DailyPlan {
  const user: UserPreferences = {
    name: partialUser.name || "Family",
    city: partialUser.city || snapshot.location.name,
    latitude: partialUser.latitude ?? snapshot.location.latitude,
    longitude: partialUser.longitude ?? snapshot.location.longitude,
    areaType: partialUser.areaType || "residential",
    lifestyle: partialUser.lifestyle || "Moderate",
    householdSize: partialUser.householdSize ?? 4,
    householdFocus: partialUser.householdFocus || "Family with Children",
    healthFlags: partialUser.healthFlags || [],
    ventilationLevel: partialUser.ventilationLevel || "Moderate Windows",
    cookingFuel: partialUser.cookingFuel || "LPG / Induction",
    hasPurifier: partialUser.hasPurifier ?? false,
    purifierRoomSizeSqm: partialUser.purifierRoomSizeSqm ?? 18,
    masksOwned: partialUser.masksOwned || "N95 / FFP2",
    commuteType: partialUser.commuteType || "Two-Wheeler",
    commuteDistanceKm: partialUser.commuteDistanceKm ?? 12,
    morningWalkHabit: partialUser.morningWalkHabit ?? true,
    morningWalkTime: partialUser.morningWalkTime || "06:30 AM",
    schoolRunTime: partialUser.schoolRunTime || "07:45 AM",
    budgetLevel: partialUser.budgetLevel || (partialUser.hasPurifier ? "medium" : "low"),
    language: partialUser.language || "en",
    familyStatus: partialUser.familyStatus || "Everyone home",
    outdoorPreferences: partialUser.outdoorPreferences || ["Walking"],
    environmentalPriorities: partialUser.environmentalPriorities || ["Family health"],
    preferredAQIStandard: standard,
    isDemoUser: partialUser.isDemoUser ?? false,
  };

  const effectiveAqi = Math.round(snapshot.aqi);
  const stdName = formatStandardName(standard);
  const aqiDetail = getAQIDetail(effectiveAqi, standard);
  const cpcbEquivAqi = toCpcbEquivalentAqi(effectiveAqi, standard, snapshot.pollutants.cpcb_aqi);
  const ventilation = getVentilationAdvice(cpcbEquivAqi);
  const outdoor = getBestWindow(snapshot);

  const hourly = snapshot.hourlyForecast || [];
  const startIdx = outdoor.bestStartIndex ?? 0;
  const endIdx = outdoor.bestEndIndex ?? Math.max(0, Math.min(hourly.length - 1, 2));
  const currentPm25 = Math.max(
    12,
    snapshot.pollutants.pm2_5.value ?? Math.round(cpcbEquivAqi * 0.45)
  );
  const morningPm25 = getPeakMorningPm25(hourly, currentPm25);
  const bestWindowPm25 = getWindowAvgPm25(hourly, startIdx, endIdx, currentPm25 * 0.78);

  const familyStatus = user.familyStatus || "Everyone home";
  const isUnwellMode = familyStatus === "Someone unwell";
  const isKidsAtSchoolMode = familyStatus === "Kids at school";
  const hasSensitiveMember =
    isUnwellMode ||
    (user.healthFlags?.length ?? 0) > 0 ||
    user.householdFocus === "Family with Children" ||
    user.householdFocus === "Seniors & Respiratory Care";
  const isVeryPoorOrWorse = cpcbEquivAqi > 200;
  const budget = user.budgetLevel || (user.hasPurifier ? "medium" : "low");
  const isHi = user.language === "hi";
  const walkDuration = user.lifestyle === "Outdoor Athlete" ? 45 : 30;

  const walkComparison = calculateExposureComparison({
    peakPm25UgM3: morningPm25,
    optimalPm25UgM3: isVeryPoorOrWorse ? bestWindowPm25 * 0.35 : bestWindowPm25,
    durationMinutes: walkDuration,
    activity: user.lifestyle === "Outdoor Athlete" ? "run" : "walk",
    peakTimeLabel: user.morningWalkTime || "6:30 AM",
    optimalTimeLabel: isVeryPoorOrWorse ? "Indoor mobility" : outdoor.suggestedWindow,
  });

  const schoolComparison = calculateExposureComparison({
    peakPm25UgM3: Math.max(morningPm25, currentPm25),
    optimalPm25UgM3: bestWindowPm25,
    durationMinutes: 25,
    activity: "school_commute",
    peakTimeLabel: "Morning smog rush (7:30–9:00 AM)",
    optimalTimeLabel: outdoor.suggestedWindow,
  });

  const eveningPm25 =
    hourly.length > 0
      ? Math.max(currentPm25, ...hourly.slice(-6).map((h) => h.pm2_5))
      : morningPm25;

  const commuteSavings = calculateCommuteSavings({
    currentMode: user.commuteType,
    roundTripKm: user.commuteDistanceKm || 12,
  });

  const purifierSizing = calculatePurifierSizing(user.purifierRoomSizeSqm || 18);
  const leafBurnSavedCo2 =
    Math.round((EMISSION_FACTORS.avoidOpenWasteBurningPerKg.co2eKgPerUnit ?? 0) * 2 * 100) / 100;
  const leafBurnSavedPm =
    Math.round((EMISSION_FACTORS.avoidOpenWasteBurningPerKg.pm25GramsPerUnit ?? 0) * 2 * 10) / 10;

  const items: DailyPlanItem[] = [
    // =========================================================================
    // A. LOW-EMISSION DAILY ROUTINE
    // =========================================================================
    {
      id: "routine-morning-inversion",
      period: "Morning",
      section: "routine",
      activity: isHi
        ? "सुबह की सैर को दोपहर की धूप या घर के अंदर शिफ्ट करें"
        : isVeryPoorOrWorse
          ? "Skip 6:30 AM outdoor walk — move mobility indoors"
          : `Shift morning walk to ${outdoor.suggestedWindow}`,
      suggestedTiming: isVeryPoorOrWorse
        ? "06:30 AM – 09:00 AM (Indoors)"
        : outdoor.suggestedWindow,
      explanation: isVeryPoorOrWorse
        ? `Early morning winter temperature inversion traps overnight soot and traffic exhaust near breathing height (~${Math.round(morningPm25)} µg/m³ PM2.5). Do stretching or spot-walking indoors today${hasSensitiveMember ? ", protecting kids, elders, and asthma/COPD members" : ""}.`
        : `Cold dawn air caps smoke close to the ground at 6:30 AM. Shifting outdoors to ${outdoor.suggestedWindow} takes advantage of midday mixing when dispersion improves.`,
      environmentalContext: `${snapshot.location.name} • ${stdName} ${effectiveAqi} (${aqiDetail.label})${user.areaType === "near main road" ? " • Main road corridor" : ""}`,
      directImpact: walkComparison.summaryText,
      exposureImpact: walkComparison.summaryText,
      calculationDetail: walkComparison.proof,
      impactBadge: `-${walkComparison.reductionPercent}% PM2.5 inhaled`,
      difficulty: "Easy",
      estimatedCost: "Free",
      completed: false,
      saved: false,
    },
    {
      id: "routine-school-errands",
      period: "Afternoon",
      section: "routine",
      activity: isHi
        ? "स्कूल यात्रा में N95 मास्क व दोपहर में बाहरी काम निपटाएँ"
        : `Masked school drop-off & batch errands during ${outdoor.suggestedWindow}`,
      suggestedTiming: `${user.schoolRunTime || "07:45 AM"} & ${outdoor.suggestedWindow}`,
      explanation: `Keep morning gate wait times brief during ${user.schoolRunTime || "07:45 AM"} wearing fitted ${user.masksOwned === "None" ? "N95 / FFP2 masks (add a family pack today)" : user.masksOwned}. Cluster groceries and bank trips into ${outdoor.suggestedWindow}.`,
      environmentalContext: `Best outdoor dispersion window: ${outdoor.suggestedWindow} (forecast ~${outdoor.forecastAqi} AQI)`,
      directImpact: schoolComparison.summaryText,
      exposureImpact: schoolComparison.summaryText,
      calculationDetail: schoolComparison.proof,
      impactBadge: `-${schoolComparison.avoidedUgPm25} µg lung load`,
      difficulty: "Easy",
      estimatedCost: "Free",
      completed: false,
      saved: false,
    },
    {
      id: "routine-evening-curfew",
      period: "Evening",
      section: "routine",
      activity: isHi
        ? "सूर्यास्त के बाद परिवार को घर के भीतर सुरक्षित रखें"
        : "Evening smog lock: wrap outdoor errands before 5:00 PM",
      suggestedTiming: "05:00 PM – Night",
      explanation:
        "After dusk, falling temperatures lock vehicle and roadside dust at chest height. Bring children's play and elder walks indoors before evening traffic peaks.",
      environmentalContext: aqiDetail.healthGuidance,
      directImpact: `Avoids ~${Math.round(eveningPm25)} µg/m³ evening PM2.5 buildup across family breathing hours.`,
      exposureImpact: `Avoids ~${Math.round(eveningPm25)} µg/m³ evening PM2.5 buildup across family breathing hours.`,
      calculationDetail: {
        formula:
          "Evening inhalation avoided = Avoided outdoor duration × Evening peak PM2.5 × Ventilation rate",
        inputs: [
          { label: "Best afternoon baseline", value: `~${Math.round(bestWindowPm25)} µg/m³ PM2.5` },
          { label: "Evening peak forecast", value: `~${Math.round(eveningPm25)} µg/m³ PM2.5` },
        ],
        explanation:
          "Pulling outdoor routines indoors before dusk skips the sharp post-sunset smog rise.",
        sourceNote: "Hourly PM2.5 forecast + USEPA inhalation rate model",
      },
      impactBadge: "Protected evening hours",
      difficulty: "Easy",
      estimatedCost: "Free",
      completed: false,
      saved: false,
    },

    // =========================================================================
    // B. BUDGET-AWARE INDOOR AIR HACKS
    // =========================================================================
    {
      id: "hack-ventilation-wet-mop",
      period: "Morning",
      section: "hacks",
      activity: ventilation.canOpenWindows
        ? "Open windows briefly for 15 min cross-breeze"
        : isHi
          ? "खिड़कियाँ बंद रखें, दरारें सील करें और गीला पोंछा लगाएँ"
          : "Seal window gaps strictly & wet-mop instead of dry broom",
      suggestedTiming: "All day indoors",
      explanation: isVeryPoorOrWorse
        ? `${ventilation.detailedAdvice} Press rolled damp towels under leaky door thresholds and wet-mop rooms once daily—dry sweeping launches settled dust right back into kids' breathing zones.`
        : `${ventilation.detailedAdvice} Wipe entry dust with a damp cloth or wet mop to prevent settled PM10 from resuspending.`,
      environmentalContext: `${stdName} ${effectiveAqi} • ${aqiDetail.label}`,
      directImpact: isVeryPoorOrWorse
        ? "Prevents >200 CPCB-equivalent outdoor air exchange and cuts resuspended indoor floor dust significantly."
        : "Controlled cross-ventilation clears indoor CO2 without pulling prolonged haze inside.",
      exposureImpact: isVeryPoorOrWorse
        ? "Keeps outdoor heavy smog out and lowers floor-level dust spikes via wet wiping."
        : "Safe short airing while blocking fine-dust resuspension.",
      calculationDetail: {
        formula:
          "Safety Rule (CPCB-equivalent): Safe <=100 (Cross-breeze) | Caution 101–200 (Best window) | Seal >200 (Do not open)",
        inputs: [
          { label: "Outdoor reading", value: `${stdName} ${effectiveAqi} (${aqiDetail.label})` },
          { label: "CPCB equivalent tier", value: `${cpcbEquivAqi}` },
          {
            label: "Home risk profile",
            value: hasSensitiveMember ? "Vulnerable household" : "Standard",
          },
        ],
        explanation: "Never recommend opening windows when outdoor AQI exceeds 200.",
        sourceNote: "AERIS CPCB Safety-Critical Rule Engine & WHO Household Air Guidance",
      },
      impactBadge: ventilation.canOpenWindows ? "Safe cross-breeze" : "Windows sealed (>200 AQI)",
      difficulty: "Easy",
      estimatedCost: "Free",
      completed: false,
      saved: false,
    },
    {
      id: "hack-filtration-no-smoke",
      period: "Night",
      section: "hacks",
      activity:
        budget === "low" || !user.hasPurifier
          ? isHi
            ? `अगरबत्ती/कॉइल बंद करें व DIY ${purifierSizing.recommendedCadrM3h} m³/h फ़िल्टर उपयोग करें`
            : `Zero incense/coils + DIY box-fan filter (${purifierSizing.recommendedCadrM3h} m³/h target)`
          : `Run HEPA purifier (>=${purifierSizing.recommendedCadrM3h} m³/h CADR) centrally`,
      suggestedTiming: "Sleeping & study hours",
      explanation:
        budget === "low" || !user.hasPurifier
          ? `Eliminate indoor smoke immediately: zero agarbatti/dhoop, mosquito coils, or smoking inside. ${purifierSizing.lowBudgetOption} ${NO_HOUSEPLANT_PURIFIER_NOTE}`
          : `For your ${purifierSizing.roomSizeSqm} m² (${purifierSizing.roomSizeSqFt} sq ft) room, place HEPA purifier 30 cm off walls on high for 20 min then quiet medium overnight, with N95 fit checks when stepping out. ${NO_HOUSEPLANT_PURIFIER_NOTE}`,
      environmentalContext: `Budget tier: ${budget.toUpperCase()} • Target 5 air changes/hr (${purifierSizing.volumeM3} m³)`,
      directImpact: purifierSizing.proof.explanation,
      exposureImpact: purifierSizing.proof.explanation,
      calculationDetail: purifierSizing.proof,
      impactBadge: `${purifierSizing.recommendedCadrM3h} m³/h CADR`,
      difficulty: "Easy",
      estimatedCost: budget === "low" ? "Low" : "Moderate",
      completed: false,
      saved: false,
    },
    {
      id: "hack-kitchen-exhaust",
      period: "Evening",
      section: "hacks",
      activity:
        user.cookingFuel === "Solid Fuel / Wood"
          ? "Shift indoor cooking away from wood/biomass to LPG or induction"
          : "Run kitchen chimney/exhaust & close bedroom doors during tadka",
      suggestedTiming: "Breakfast & Dinner Prep",
      explanation:
        user.cookingFuel === "Solid Fuel / Wood"
          ? "Solid biomass smoke sends kitchen PM2.5 past 1,000 µg/m³. Prioritize LPG or an electric induction plate indoors away from elderly or infants."
          : "Tadka, frying, and unvented gas burners create steep PM2.5 + NO2 spikes inside sealed winter homes. Turn the exhaust fan/chimney on 5 min early and shut bedroom doors for 15 min after.",
      environmentalContext: `Logged cooking fuel: ${user.cookingFuel || "LPG / Induction"}`,
      directImpact:
        user.cookingFuel === "Solid Fuel / Wood"
          ? `Displacing solid fuel avoids ~${EMISSION_FACTORS.cleanCookingSwitchPerDay.pm25GramsPerUnit} g harmful PM2.5 and ~${EMISSION_FACTORS.cleanCookingSwitchPerDay.co2eKgPerUnit} kg CO₂e/day.`
          : "Dedicated kitchen extraction captures stove plumes before they settle in bedrooms.",
      exposureImpact:
        user.cookingFuel === "Solid Fuel / Wood"
          ? "Removes severe acute indoor smoke bursts for women, infants, and elders."
          : "Keeps sleeping spaces ~25–40% lower in cooking PM2.5/NO2 spikes.",
      emissionImpact:
        user.cookingFuel === "Solid Fuel / Wood"
          ? `Clean LPG/induction cooking avoids ~${EMISSION_FACTORS.cleanCookingSwitchPerDay.co2eKgPerUnit} kg CO₂e and ~${EMISSION_FACTORS.cleanCookingSwitchPerDay.pm25GramsPerUnit} g PM2.5/day.`
          : undefined,
      calculationDetail:
        user.cookingFuel === "Solid Fuel / Wood"
          ? {
              formula: "Daily reduction = Household biomass cookstove displacement benchmark",
              inputs: [
                { label: "Fuel replaced", value: `${user.cookingFuel}` },
                {
                  label: "PM2.5 avoided",
                  value: `${EMISSION_FACTORS.cleanCookingSwitchPerDay.pm25GramsPerUnit} g/day`,
                },
                {
                  label: "CO₂e avoided",
                  value: `${EMISSION_FACTORS.cleanCookingSwitchPerDay.co2eKgPerUnit} kg/day`,
                },
              ],
              explanation:
                "Clean fuels prevent intense indoor soot emissions in closed winter kitchens.",
              sourceNote: EMISSION_FACTORS.cleanCookingSwitchPerDay.source,
            }
          : {
              formula:
                "Localized source capture = Kitchen exhaust fan + Closed interior bedroom doors",
              inputs: [
                { label: "Cooking fuel", value: `${user.cookingFuel || "LPG / Induction"}` },
                { label: "Post-cook vent hold", value: "15 minutes" },
              ],
              explanation:
                "Exhausting directly at the burner prevents fine particles drifting across the flat.",
              sourceNote: "WHO Indoor Fuel Combustion & Residential Kitchen Ventilation Guidance",
            },
      impactBadge: "Kitchen plume control",
      difficulty: "Easy",
      estimatedCost: "Free",
      completed: false,
      saved: false,
    },

    // =========================================================================
    // C. SUSTAINABLE ALTERNATIVES
    // =========================================================================
    {
      id: "alt-commute-carpool-metro",
      period: "Morning",
      section: "alternatives",
      activity:
        user.commuteType === "Car / Cab"
          ? isHi
            ? `सोलो कार की जगह मेट्रो या कारपूल अपनाएँ (${user.commuteDistanceKm || 12} km)`
            : `Carpool / Metro commute instead of solo car (${user.commuteDistanceKm || 12} km)`
          : user.commuteType === "Two-Wheeler"
            ? `Metro / electric bus instead of two-wheeler (${user.commuteDistanceKm || 12} km)`
            : "Batch neighborhood errands & walk masked (<1.5 km trips)",
      suggestedTiming: "Office & Market Commutes",
      explanation:
        user.commuteType === "Car / Cab" || user.commuteType === "Two-Wheeler"
          ? `Solo petrol driving during stagnant winter wind dumps tailpipe PM2.5 and NO2 directly at ground level. Switching to Metro, electric bus, or shared Carpool cuts shared smog load and lowers exposure to congested exhaust.`
          : "Keep your zero/low-emission travel pattern today and bundle market stops to eliminate unnecessary short cold-start trips.",
      environmentalContext: `Logged commute: ${user.commuteType} • ${user.commuteDistanceKm || 12} km/day`,
      directImpact: commuteSavings.summaryText,
      exposureImpact:
        user.commuteType === "Two-Wheeler"
          ? "Moving from an open two-wheeler to enclosed Metro + N95 cuts direct traffic PM2.5 inhalation markedly."
          : "Reduces time idling inside bumper-to-bumper diesel/petrol exhaust plumes.",
      emissionImpact: commuteSavings.summaryText,
      calculationDetail: commuteSavings.proof,
      impactBadge: `-${commuteSavings.co2SavedKgPerDay} kg CO₂e/day`,
      difficulty: "Moderate",
      estimatedCost: "Low",
      completed: false,
      saved: false,
    },
    {
      id: "alt-zero-leaf-burning",
      period: "Evening",
      section: "alternatives",
      activity: isHi
        ? "पत्ते/कचरा न जलाएँ व सोसाइटी में धुआँ रिपोर्ट करें"
        : "Zero leaf/trash burning & report smoky fires to your RWA",
      suggestedTiming: "Community & Lane Care",
      explanation:
        "One smouldering pile of dry winter leaves or garden waste spreads carcinogenic PM2.5 across every adjacent floor. Compost dry leaves in society pits and log smoky burn sites right inside the AERIS Society tab so your RWA can intervene.",
      environmentalContext: "Hyperlocal open biomass burning prevention",
      directImpact: `Preventing 2 kg dry-leaf/waste burning avoids ~${leafBurnSavedPm} g toxic PM2.5 and ~${leafBurnSavedCo2} kg CO₂e near bedrooms.`,
      emissionImpact: `Avoiding 2 kg of open leaf/trash smoke spares ~${leafBurnSavedPm} g PM2.5 and ~${leafBurnSavedCo2} kg CO₂e directly in your block.`,
      calculationDetail: {
        formula:
          "Avoided PM2.5 = Mass unburned (2 kg) × 8.5 g/kg | Avoided CO₂e = 2 kg × 1.45 kg/kg",
        inputs: [
          { label: "Typical swept leaf pile", value: "2 kg" },
          {
            label: "PM2.5 factor",
            value: `${EMISSION_FACTORS.avoidOpenWasteBurningPerKg.pm25GramsPerUnit} g/kg`,
          },
          {
            label: "CO₂e factor",
            value: `${EMISSION_FACTORS.avoidOpenWasteBurningPerKg.co2eKgPerUnit} kg/kg`,
          },
        ],
        explanation:
          "Open low-temperature burning generates far denser fine smoke per kg than enclosed engines.",
        sourceNote: EMISSION_FACTORS.avoidOpenWasteBurningPerKg.source,
      },
      impactBadge: `-${leafBurnSavedPm} g toxic PM2.5`,
      difficulty: "Easy",
      estimatedCost: "Free",
      completed: false,
      saved: false,
    },
  ];

  // Ensure helper stays type-checked cleanly for forecast slots
  if (hourly[startIdx]) {
    void getSlotAqi(hourly[startIdx], standard);
  }

  const statusContextNote = isUnwellMode
    ? "Household status: Someone unwell — keeping quiet indoor filtration steady & prioritizing medical comfort."
    : isKidsAtSchoolMode
      ? "Household status: Kids at school — timed fitted-N95 school pickup & calmer post-school indoor hours."
      : "Household status: Everyone home — coordinating indoor seal, cooking exhaust, and midday window errands together.";

  return {
    id: `plan-${Date.now()}`,
    date: new Date().toISOString().split("T")[0],
    city: snapshot.location.name,
    generalSummary: isVeryPoorOrWorse
      ? `Severe winter smog defense in ${snapshot.location.name} (${stdName} ${effectiveAqi} • ${aqiDetail.label}). Keep windows closed, shift walks indoors or to ${outdoor.suggestedWindow}, and cut neighborhood tailpipe & burning emissions. ${statusContextNote}`
      : isUnwellMode
        ? `Gentle respiratory recovery plan for ${snapshot.location.name} (${stdName} ${effectiveAqi} • ${aqiDetail.label}). Someone at home is unwell — minimize exertion outdoors; safest window is ${outdoor.suggestedWindow}.`
        : `Balanced clean-air plan for ${snapshot.location.name} (${stdName} ${effectiveAqi} • ${aqiDetail.label}). Best outdoor window is ${outdoor.suggestedWindow}. ${statusContextNote}`,
    items,
    generatedAt: new Date().toISOString(),
    isAiGenerated: false,
  };
}

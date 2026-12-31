import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assessWinterSmogAndCommunity } from "@/services/environment/winter-smog-engine";
import {
  calculateCommuteSavings,
  calculateExposureComparison,
  calculatePurifierSizing,
  NO_HOUSEPLANT_PURIFIER_NOTE,
} from "@/services/calculators/impact-calculators";
import {
  calculateOutdoorFitness,
  evaluateOutdoorWindows,
  getBestWindow,
  getForecastCpcbAqis,
  getSlotAqi,
} from "@/services/environment/outdoor-window-engine";
import {
  calculateCPCBSubIndex,
  computeCPCBNationalAqi,
  computeCPCBSeriesPointAqi,
  computeRollingAverage,
  formatStandardName,
  getCPCBSpectrumPercent,
  getIndoorRoomState,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import {
  getAQIDetail,
  getEuropeanAQICategory,
  getStandardSpectrumPercent,
  getUSAQICategory,
  getWeatherConditionDescription,
  normalizeAQICategory,
} from "@/services/environment/aqi-standards";
import {
  generateRealisticDemoSnapshot,
  getEnvironmentalSnapshot,
} from "@/services/environment/normalizer";
import {
  fetchAirQualityData,
  fetchWeatherData,
  searchLocations,
} from "@/services/environment/open-meteo-client";
import {
  calculateIndoorGuidance,
  getTailoredIndoorHacks,
} from "@/services/indoor-air/indoor-engine";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";
import {
  askGeminiAssistant,
  buildSystemPrompt,
  explainDailyPlanWithGemini,
  fallbackAERISResponse,
} from "@/services/ai/gemini-provider";
import {
  StructuredChatReplySchema,
  StructuredDailyPlanOutputSchema,
  containsUrgentSymptoms,
  mentionsHouseplantPurifiers,
} from "@/services/ai/plan-schema";
import { createRateLimiter, enforceIpRateLimit, getClientIp } from "@/lib/rate-limit";
import { getErrorMessage } from "@/lib/errors";
import { isValidDailyPlan } from "@/lib/validation/plan-guard";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { EnvironmentalSnapshot, LocationInfo } from "@/types/environment";
import { NextRequest } from "next/server";

const DELHI: LocationInfo = {
  name: "New Delhi",
  region: "Delhi NCR",
  country: "India",
  countryCode: "IN",
  latitude: 28.6139,
  longitude: 77.209,
  timezone: "Asia/Kolkata",
};

const MUMBAI: LocationInfo = {
  name: "Mumbai",
  region: "Maharashtra",
  country: "India",
  countryCode: "IN",
  latitude: 19.076,
  longitude: 72.8777,
  timezone: "Asia/Kolkata",
};

const BENGALURU: LocationInfo = {
  name: "Bengaluru",
  region: "Karnataka",
  country: "India",
  countryCode: "IN",
  latitude: 12.9716,
  longitude: 77.5946,
  timezone: "Asia/Kolkata",
};

const JAIPUR: LocationInfo = {
  name: "Jaipur",
  region: "Rajasthan",
  country: "India",
  countryCode: "IN",
  latitude: 26.9124,
  longitude: 75.7873,
  timezone: "Asia/Kolkata",
};

function makeCustomSnapshot(overrides?: Partial<EnvironmentalSnapshot>): EnvironmentalSnapshot {
  const base = generateRealisticDemoSnapshot(DELHI, "CPCB", new Date("2026-11-26T09:00:00+05:30"));
  return {
    ...base,
    ...overrides,
    weather: { ...base.weather, ...(overrides?.weather || {}) },
    pollutants: { ...base.pollutants, ...(overrides?.pollutants || {}) },
  };
}

describe("Unit Coverage: Environment, Calculators, Planners, and Lib Utilities", () => {
  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("covers Winter Smog engine severity levels, inversion signals, and US/EU conversions", () => {
    const severeColdSnap = makeCustomSnapshot({
      aqi: 390,
      aqiStandard: "CPCB",
      weather: {
        temperatureC: 11,
        relativeHumidity: 78,
        precipitationMm: 0,
        windSpeedKmh: 3.5,
        windDirectionDeg: 300,
        weatherCode: 45,
        conditionDescription: "Dense smog",
      },
    });
    const severeAssessment = assessWinterSmogAndCommunity(severeColdSnap, {
      householdFocus: "Seniors & Respiratory Care",
      householdSize: 5,
    });
    expect(severeAssessment.severity).toBe("Severe Smog Inversion");
    expect(severeAssessment.familyAdvisory).toMatch(/older family members|Do not ventilate/i);

    const cleanWindySnap = makeCustomSnapshot({
      aqi: 45,
      aqiStandard: "CPCB",
      pollutants: { ...severeColdSnap.pollutants, cpcb_aqi: 45 },
      weather: {
        temperatureC: 24,
        relativeHumidity: 42,
        precipitationMm: 0,
        windSpeedKmh: 16,
        windDirectionDeg: 270,
        weatherCode: 1,
        conditionDescription: "Mainly clear",
      },
    });
    const cleanAssessment = assessWinterSmogAndCommunity(cleanWindySnap);
    expect(cleanAssessment.severity).toBe("Clear Dispersion");

    const euModSnap = generateRealisticDemoSnapshot(JAIPUR, "EU");
    expect(assessWinterSmogAndCommunity(euModSnap).severity).toBeTruthy();

    const poorSnap = makeCustomSnapshot({
      aqi: 245,
      pollutants: { ...severeColdSnap.pollutants, cpcb_aqi: 245 },
      weather: {
        ...severeColdSnap.weather,
        temperatureC: 19,
        relativeHumidity: 62,
        windSpeedKmh: 8,
      },
    });
    expect(assessWinterSmogAndCommunity(poorSnap).severity).toBe("Severe Smog Inversion");

    const elevatedSnap = makeCustomSnapshot({
      aqi: 140,
      pollutants: {
        ...severeColdSnap.pollutants,
        cpcb_aqi: 140,
        pm2_5: { value: 65, unit: "µg/m³", displayName: "PM2.5" },
      },
      weather: {
        ...severeColdSnap.weather,
        temperatureC: 20,
        relativeHumidity: 60,
        windSpeedKmh: 9,
      },
    });
    expect(
      assessWinterSmogAndCommunity(elevatedSnap, {
        householdFocus: "Family with Children",
        householdSize: 1,
      }).severity
    ).toBe("Elevated Urban Smog");

    const mildHazeSnap = makeCustomSnapshot({
      aqi: 88,
      pollutants: {
        ...severeColdSnap.pollutants,
        cpcb_aqi: 88,
        pm2_5: { value: 38, unit: "µg/m³", displayName: "PM2.5" },
      },
      weather: {
        ...severeColdSnap.weather,
        temperatureC: 17,
        relativeHumidity: 70,
        windSpeedKmh: 5,
      },
    });
    const hubMild = assessWinterSmogAndCommunity(mildHazeSnap, {
      householdFocus: "Neighborhood / Community Hub",
      householdSize: 1,
    });
    expect(hubMild.severity).toBe("Mild Evening Haze");
    expect(hubMild.familyAdvisory).toContain("carpool");

    const generalMild = assessWinterSmogAndCommunity(mildHazeSnap, {
      householdFocus: "General Household",
      householdSize: 3,
    });
    expect(generalMild.isWinterSmogAlert).toBe(false);
    expect(
      assessWinterSmogAndCommunity(cleanWindySnap, {
        householdFocus: "Seniors & Respiratory Care",
      }).familyAdvisory
    ).toMatch(/Gentle outdoor strolls/i);
  });

  it("covers Impact Calculators across commute modes, breathing rates, zero/flat cases, and purifier clamps", () => {
    const flatExposure = calculateExposureComparison({
      peakPm25UgM3: 100,
      optimalPm25UgM3: 110,
      durationMinutes: 5,
      activity: "rest",
      peakTimeLabel: "07:00 AM",
      optimalTimeLabel: "02:00 PM",
    });
    expect(flatExposure.reductionPercent).toBe(0);
    expect(flatExposure.avoidedUgPm25).toBe(0);
    expect(flatExposure.summaryText).toMatch(/flat/i);

    const runExposure = calculateExposureComparison({
      peakPm25UgM3: 220,
      optimalPm25UgM3: 90,
      durationMinutes: 45,
      activity: "run",
      peakTimeLabel: "06:30 AM",
      optimalTimeLabel: "02:00 PM",
    });
    expect(runExposure.reductionPercent).toBeGreaterThan(50);

    const carSave = calculateCommuteSavings({ currentMode: "Car / Cab", roundTripKm: 20 });
    expect(carSave.co2SavedKgPerDay).toBeGreaterThan(2);
    expect(carSave.summaryText).toContain("Metro");

    const busSave = calculateCommuteSavings({ currentMode: "Bus", roundTripKm: 10 });
    expect(busSave.co2SavedKgPerDay).toBeGreaterThan(0);

    const walkSave = calculateCommuteSavings({ currentMode: "Walking / Cycling", roundTripKm: 4 });
    expect(walkSave.co2SavedKgPerDay).toBeGreaterThan(0);

    const tinyPurifier = calculatePurifierSizing(2);
    expect(tinyPurifier.roomSizeSqm).toBe(6);
    const hugePurifier = calculatePurifierSizing(300, 3);
    expect(hugePurifier.roomSizeSqm).toBe(120);
    expect(hugePurifier.recommendedCadrM3h).toBe(1800);
    expect(NO_HOUSEPLANT_PURIFIER_NOTE).toContain("under 2%");
  });

  it("covers Outdoor Window Engine branches: preferred ranges, empty forecast, temperature & wind penalties", () => {
    const emptySnap = makeCustomSnapshot({ hourlyForecast: [], aqi: 215 });
    const emptyWindow = getBestWindow(emptySnap);
    expect(emptyWindow.suggestedWindow).toBe("1:00 PM – 3:00 PM");
    expect(emptyWindow.allWindowsPoor).toBe(true);

    const emptyGoodSnap = makeCustomSnapshot({ hourlyForecast: [], aqi: 75 });
    expect(getBestWindow(emptyGoodSnap).allWindowsPoor).toBe(false);

    const extremeSlotsSnap = makeCustomSnapshot({
      hourlyForecast: [
        {
          time: "2026-11-26T07:00:00.000Z",
          usAqi: 180,
          europeanAqi: 70,
          pm2_5: 90,
          pm10: 150,
          o3: 45,
          co: 900,
          no2: 50,
          so2: 15,
          temperatureC: 37,
          relativeHumidity: 40,
          windSpeedKmh: 2,
          weatherCode: 1,
        },
        {
          time: "2026-11-26T10:00:00.000Z",
          cpcbAqi: 65,
          usAqi: 60,
          europeanAqi: 22,
          pm2_5: 25,
          pm10: 45,
          temperatureC: 7,
          relativeHumidity: 65,
          windSpeedKmh: 35,
          weatherCode: 3,
        },
        {
          time: "2026-11-26T14:00:00.000Z",
          cpcbAqi: 55,
          usAqi: 52,
          europeanAqi: 18,
          pm2_5: 22,
          pm10: 40,
          temperatureC: 22,
          relativeHumidity: 50,
          windSpeedKmh: 10,
          weatherCode: 0,
        },
        {
          time: "2026-11-26T18:30:00.000Z",
          cpcbAqi: 260,
          usAqi: 210,
          europeanAqi: 85,
          pm2_5: 130,
          pm10: 210,
          temperatureC: 16,
          relativeHumidity: 70,
          windSpeedKmh: 3,
          weatherCode: 45,
        },
      ],
    });

    expect(getSlotAqi(extremeSlotsSnap.hourlyForecast[0], "CPCB")).toBeGreaterThan(100);
    expect(getSlotAqi(extremeSlotsSnap.hourlyForecast[0], "EU")).toBe(70);
    expect(getSlotAqi(extremeSlotsSnap.hourlyForecast[0], "US")).toBe(180);

    const aqis = getForecastCpcbAqis(extremeSlotsSnap.hourlyForecast);
    expect(aqis).toHaveLength(4);

    expect(
      calculateOutdoorFitness(extremeSlotsSnap.hourlyForecast[0], "cycling", "CPCB")
    ).toBeLessThan(80);
    expect(
      calculateOutdoorFitness(extremeSlotsSnap.hourlyForecast[1], "unknown_act", "US")
    ).toBeGreaterThan(40);

    const emptyEval = evaluateOutdoorWindows(emptySnap, "walking", "morning");
    expect(emptyEval.timeRange).toBe("MORNING");
    expect(emptyEval.allWindowsPoor).toBe(true);
    expect(evaluateOutdoorWindows(emptyGoodSnap, "errands").allWindowsPoor).toBe(false);

    const morningEval = evaluateOutdoorWindows(extremeSlotsSnap, "walking", "morning");
    const afternoonEval = evaluateOutdoorWindows(extremeSlotsSnap, "running", "afternoon");
    const eveningEval = evaluateOutdoorWindows(extremeSlotsSnap, "commuting", "evening");
    const anyEval = evaluateOutdoorWindows(extremeSlotsSnap, "errands", "any");
    const defaultEval = evaluateOutdoorWindows(extremeSlotsSnap, "errands");

    expect(morningEval.timeRange).toBe("MORNING");
    expect(afternoonEval.timeRange).toBe("AFTERNOON");
    expect(eveningEval.timeRange).toBe("EVENING");
    expect(anyEval.timeRange).toBe("ANY");
    expect(defaultEval.timeRange).toBe("DAYTIME");
  });

  it("covers CPCB breakpoints, rolling averages, US/EU bands, weather codes, and category normalization", () => {
    expect(calculateCPCBSubIndex("coMg", 2.5)).toBeGreaterThan(100);
    expect(calculateCPCBSubIndex("pm2_5", 900)).toBe(500);
    expect(computeRollingAverage([], 0)).toBeNull();
    expect(computeRollingAverage([null, undefined, 40, 60], 3, 2)).toBe(50);

    const coDom = computeCPCBNationalAqi({ pm2_5: 10, coUgM3: 18000, o3: 50, no2: 20, so2: 15 });
    expect(coDom.dominantPollutant).toBe("CO");
    const multiSeries = computeCPCBSeriesPointAqi(
      { pm2_5: [35, 95], pm10: [80, 140], o3: [80, 120], coUgM3: [1000, 1200] },
      1
    );
    expect(multiSeries.o3_8hAvg).toBe(100);

    expect(formatStandardName("US")).toBe("US EPA AQI");
    expect(formatStandardName("EU")).toBe("European AQI");
    expect(formatStandardName("CPCB")).toBe("Indian AQI (CPCB)");

    expect(toCpcbEquivalentAqi(15, "EU")).toBeLessThanOrEqual(50);
    expect(toCpcbEquivalentAqi(30, "EU")).toBeGreaterThan(50);
    expect(toCpcbEquivalentAqi(60, "EU")).toBeGreaterThan(100);
    expect(toCpcbEquivalentAqi(90, "EU")).toBeGreaterThan(200);
    expect(toCpcbEquivalentAqi(120, "EU")).toBe(350);
    expect(toCpcbEquivalentAqi(45, "US", 188)).toBe(188);

    expect(getIndoorRoomState(60, true).level).toBe("safe");
    expect(getIndoorRoomState(60, false).level).toBe("safe");
    expect(getIndoorRoomState(150).level).toBe("caution");
    expect(getIndoorRoomState(260).level).toBe("seal");
    expect(getVentilationAdvice(60).canOpenWindows).toBe(true);
    expect(getVentilationAdvice(150).level).toBe("caution");
    expect(getVentilationAdvice(260).canOpenWindows).toBe(false);
    expect(getCPCBSpectrumPercent(250)).toBeGreaterThan(40);
    expect(getStandardSpectrumPercent(75, "CPCB")).toBeGreaterThan(15);

    [25, 75, 125, 175, 250, 350].forEach((val) => {
      expect(getUSAQICategory(val).category).toBeTruthy();
      expect(getAQIDetail(val, "US").category).toBeTruthy();
    });
    [10, 30, 50, 70, 90, 120].forEach((val) => {
      expect(getEuropeanAQICategory(val).category).toBeTruthy();
      expect(getAQIDetail(val, "EU").category).toBeTruthy();
    });

    [0, 1, 2, 3, 45, 51, 61, 71, 80, 95, 999].forEach((code) => {
      expect(getWeatherConditionDescription(code, 20, 40, "CPCB")).toBeTruthy();
    });
    expect(getWeatherConditionDescription(0, 130, 300, "CPCB")).toBe("Smog");
    expect(getWeatherConditionDescription(0, 70, 140, "CPCB")).toBe("Haze");

    expect(normalizeAQICategory(undefined)).toBe("Very Poor");
    expect(normalizeAQICategory("Moderate (101–200)")).toBe("Moderate");
    expect(normalizeAQICategory("Unmapped Label", "Good")).toBe("Good");
  });

  it("covers Open-Meteo client and Normalizer live/cached/fallback paths with mocked fetch", async () => {
    const fetchSpy = vi.spyOn(global, "fetch");

    // 1. Geocoding success, empty, HTTP error, network error
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        results: [
          {
            name: "Jaipur",
            admin1: "Rajasthan",
            country: "India",
            country_code: "IN",
            latitude: 26.9124,
            longitude: 75.7873,
            timezone: "Asia/Kolkata",
          },
        ],
      }),
    } as Response);
    const locs = await searchLocations("Jaipur", 3);
    expect(locs).toHaveLength(1);
    expect(locs[0].name).toBe("Jaipur");

    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({}) } as Response);
    expect(await searchLocations("Nowhere")).toEqual([]);

    fetchSpy.mockResolvedValueOnce({ ok: false, status: 503, statusText: "Down" } as Response);
    expect(await searchLocations("Fail")).toEqual([]);

    fetchSpy.mockRejectedValueOnce(new Error("Network down"));
    expect(await searchLocations("Crash")).toEqual([]);

    // 2. fetchAirQualityData & fetchWeatherData non-ok / error paths
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 500, statusText: "Err" } as Response);
    expect(await fetchAirQualityData(28, 77)).toBeNull();
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 502, statusText: "BadGw" } as Response);
    expect(await fetchWeatherData(28, 77)).toBeNull();

    // 3. Full live getEnvironmentalSnapshot -> Cached on immediate repeat
    const nowIsoHour = new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 13) + ":00";
    const hours = Array.from({ length: 12 }, (_, idx) => {
      const d = new Date(Date.now() + (19800 + idx * 3600) * 1000);
      return d.toISOString().slice(0, 13) + ":00";
    });
    hours[0] = nowIsoHour;

    fetchSpy
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          latitude: 26.9124,
          longitude: 75.7873,
          generationtime_ms: 2.1,
          utc_offset_seconds: 19800,
          timezone: "Asia/Kolkata",
          hourly: {
            time: hours,
            pm10: hours.map(() => 95),
            pm2_5: hours.map(() => 68),
            carbon_monoxide: hours.map(() => 950),
            nitrogen_dioxide: hours.map(() => 42),
            sulphur_dioxide: hours.map(() => 12),
            ozone: hours.map(() => 55),
            us_aqi: hours.map(() => 145),
            european_aqi: hours.map(() => 64),
          },
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          latitude: 26.9124,
          longitude: 75.7873,
          current: {
            time: nowIsoHour,
            temperature_2m: 23,
            apparent_temperature: 22,
            surface_pressure: 1012,
            uv_index: 4,
            relative_humidity_2m: 52,
            precipitation: 0,
            weather_code: 1,
            wind_speed_10m: 9,
            wind_direction_10m: 290,
          },
          hourly: {
            time: hours,
            temperature_2m: hours.map(() => 23),
            relative_humidity_2m: hours.map(() => 52),
            wind_speed_10m: hours.map(() => 9),
            weather_code: hours.map(() => 1),
          },
        }),
      } as Response);

    const liveSnap = await getEnvironmentalSnapshot(JAIPUR, "CPCB", true);
    expect(liveSnap.provider).toBe("Open-Meteo");
    expect(liveSnap.dataFreshness).toBe("Live");

    const cachedSnap = await getEnvironmentalSnapshot(JAIPUR, "CPCB", false);
    expect(cachedSnap.dataFreshness).toBe("Cached");

    // 4. Coastal / Bengaluru / US demo variations
    const coastalEu = generateRealisticDemoSnapshot(MUMBAI, "EU");
    expect(coastalEu.aqiStandard).toBe("EU");
    const blrUs = generateRealisticDemoSnapshot(BENGALURU, "US");
    expect(blrUs.aqiStandard).toBe("US");
  });

  it("covers Indoor Engine hacks sorting & ventilation advisories across AQI and household variants", () => {
    const assessment = {
      roomType: "Kitchen" as const,
      roomAreaSqMeters: 16,
      ceilingHeightMeters: 2.75,
      occupancyCount: 3,
      ventilationType: "Closed / Minimal" as const,
      hasAirPurifier: false,
      cookingFuel: "Solid Fuel / Wood" as const,
      roadProximity: "Near busy arterial road" as const,
      indoorSmokeSources: true,
    };

    const hacks = getTailoredIndoorHacks(assessment, 320);
    expect(hacks.length).toBeGreaterThan(3);

    const highGuidance = calculateIndoorGuidance(assessment, 320, "1:00 PM – 3:00 PM");
    expect(highGuidance.optimalVentilationWindow).toBe("Do not open windows");
    expect(highGuidance.recommendations.some((r) => /Solid Fuel/i.test(r.title))).toBe(true);

    const modGuidance = calculateIndoorGuidance(
      { ...assessment, hasAirPurifier: true, roomType: "Bedroom" },
      140
    );
    expect(modGuidance.optimalVentilationWindow).toContain("Brief airing only");

    const cleanGuidance = calculateIndoorGuidance(assessment, 65);
    expect(cleanGuidance.optimalVentilationWindow).toContain("cross-breeze");
  });

  it("covers Daily Planner, AI fallback heuristics, system prompts, and schema guards", async () => {
    const severeSnap = makeCustomSnapshot({ aqi: 340, aqiStandard: "CPCB" });
    const moderateSnap = makeCustomSnapshot({
      aqi: 95,
      aqiStandard: "CPCB",
      pollutants: { ...severeSnap.pollutants, cpcb_aqi: 95 },
    });

    const hiPlan = generateDailyPlan(severeSnap, {
      language: "hi",
      familyStatus: "Someone unwell",
      budgetLevel: "low",
      commuteType: "Car / Cab",
      areaType: "near main road",
      lifestyle: "Outdoor Athlete",
    });
    expect(hiPlan.items.length).toBeGreaterThanOrEqual(6);
    expect(hiPlan.generalSummary).toContain("Someone unwell");

    const schoolModPlan = generateDailyPlan(moderateSnap, {
      language: "en",
      familyStatus: "Kids at school",
      budgetLevel: "high",
      hasPurifier: true,
      commuteType: "Walking / Cycling",
      masksOwned: "None",
    });
    expect(schoolModPlan.generalSummary).toMatch(/Balanced clean-air plan.*New Delhi/i);

    const sysPrompt = buildSystemPrompt(severeSnap, {
      name: "Sharma Family",
      city: "New Delhi",
      latitude: 28.6139,
      longitude: 77.209,
      areaType: "near main road",
      lifestyle: "Moderate",
      householdSize: 4,
      commuteType: "Two-Wheeler",
      language: "hi",
      outdoorPreferences: ["Walking"],
      environmentalPriorities: ["Family health"],
      preferredAQIStandard: "CPCB",
      isDemoUser: false,
    });
    expect(sysPrompt).toContain("RULE 2 (HEALTH GUARDRAIL)");
    expect(sysPrompt).toContain("Hindi");

    expect(containsUrgentSymptoms("Father has severe wheezing and chest pain")).toBe(true);
    expect(containsUrgentSymptoms("What window should I open?")).toBe(false);
    expect(mentionsHouseplantPurifiers("Do snake plants clean indoor smog?")).toBe(true);
    expect(mentionsHouseplantPurifiers("Run HEPA purifier tonight")).toBe(false);

    const urgentHi = fallbackAERISResponse({
      message: "Severe chest pain and breathlessness right now",
      userPreferences: { language: "hi" },
      environmentalSnapshot: severeSnap,
    });
    expect(urgentHi.urgentMedicalCare).toBe(true);

    const plantsReply = fallbackAERISResponse({
      message: "Do houseplants clean winter smog?",
      environmentalSnapshot: severeSnap,
    });
    expect(plantsReply.reply).toContain("under 2%");

    const cricketClean = fallbackAERISResponse({
      message: "Can kids play cricket outside?",
      environmentalSnapshot: moderateSnap,
    });
    expect(cricketClean.reply).toContain("cleanest outdoor slot");

    const indoorHackReply = fallbackAERISResponse({
      message: "Should I open a window or get an N95 mask and purifier?",
      environmentalSnapshot: severeSnap,
    });
    expect(indoorHackReply.reply).toContain("Corsi-Rosenthal");

    const defaultReply = fallbackAERISResponse({
      message: "Summarize air status today",
      environmentalSnapshot: severeSnap,
    });
    expect(defaultReply.reply).toContain("Best outdoor window");

    // Without GEMINI_API_KEY, both async entrypoints cleanly return fallback
    const noKeyChat = await askGeminiAssistant({ message: "Give me indoor hacks" });
    expect(noKeyChat.provider).toBe("fallback");
    const noKeyPlan = await explainDailyPlanWithGemini({
      snapshot: severeSnap,
      user: { language: "en" },
      deterministicPlan: schoolModPlan,
    });
    expect(noKeyPlan.provider).toBe("fallback");

    expect(
      StructuredDailyPlanOutputSchema.safeParse({
        headline: "Headline",
        summary: "Short summary text here",
        airAdvisory: "Seal windows today",
        actions: [
          {
            id: "1",
            section: "routine",
            title: "Shift walk",
            description: "Walk indoors today cleanly.",
            reason: "PM2.5 is elevated.",
          },
          {
            id: "2",
            section: "hacks",
            title: "Seal gaps",
            description: "Place damp towel under door.",
            reason: "Stops outdoor infiltration.",
          },
          {
            id: "3",
            section: "alternatives",
            title: "Take Metro",
            description: "Avoid driving car during peak.",
            reason: "Cuts road tailpipe emissions.",
          },
        ],
      }).success
    ).toBe(true);

    expect(
      StructuredChatReplySchema.safeParse({
        urgency: "normal",
        reply: "Detailed clean-air answer for your home today.",
      }).success
    ).toBe(true);
  });

  it("covers src/lib helpers: rate-limit pruning/headers, errors, plan-guard, i18n strings, and supabase client", async () => {
    const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2, maxEntries: 3 });
    expect(limiter.check("ip-1", 100).allowed).toBe(true);
    expect(limiter.check("ip-1", 200).allowed).toBe(true);
    const blocked = limiter.check("ip-1", 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);

    // Fill maxEntries and force stale eviction after window expires
    expect(limiter.check("ip-2", 400).allowed).toBe(true);
    expect(limiter.check("ip-3", 500).allowed).toBe(true);
    expect(limiter.check("ip-4", 2000).allowed).toBe(true);
    expect(limiter.size()).toBeLessThanOrEqual(3);

    const reqRealIp = new NextRequest("http://localhost:3000/api/v1/test", {
      headers: { "x-real-ip": "10.20.30.40" },
    });
    expect(getClientIp(reqRealIp)).toBe("10.20.30.40");

    const reqForwarded = new NextRequest("http://localhost:3000/api/v1/test", {
      headers: { "x-forwarded-for": "192.0.2.1, 10.0.0.1" },
    });
    expect(getClientIp(reqForwarded)).toBe("192.0.2.1");

    const reqFallback = new NextRequest("http://localhost:3000/api/v1/test");
    expect(getClientIp(reqFallback)).toBe("local-client");

    const tinyLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 1 });
    expect(enforceIpRateLimit(tinyLimiter, reqFallback, "Wait!")).toBeNull();
    const res429 = enforceIpRateLimit(tinyLimiter, reqFallback, "Slow down!");
    expect(res429?.status).toBe(429);

    expect(getErrorMessage(new Error("Boom"))).toBe("Boom");
    expect(getErrorMessage("String error")).toBe("String error");
    expect(getErrorMessage({ code: 500 }, "Fallback")).toBe("Fallback");

    expect(isValidDailyPlan(null)).toBe(false);
    expect(isValidDailyPlan({ items: [] })).toBe(false);
    expect(isValidDailyPlan({ items: [null] })).toBe(false);
    expect(
      isValidDailyPlan({
        items: [{ section: "routine", activity: "Walk inside" }],
      })
    ).toBe(true);

    expect(getLocaleStrings("en").nav.today).toBe("Today");
    expect(getLocaleStrings("hi").nav.today).toBe("आज");
    expect(getLocaleStrings("unknown" as "en").nav.today).toBe("Today");

    expect(typeof isSupabaseConfigured).toBe("boolean");
    if (!isSupabaseConfigured) {
      expect(supabase).toBeNull();
    }

    // Exercise configured supabase client branch with isolated module reload
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example-aeris.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test";
    vi.resetModules();
    const configuredMod = await import("@/lib/supabase/client");
    expect(configuredMod.isSupabaseConfigured).toBe(true);
    expect(configuredMod.supabase).not.toBeNull();
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
    vi.resetModules();
  });
});

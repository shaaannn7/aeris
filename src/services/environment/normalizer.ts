import {
  AQIStandard,
  CurrentWeather,
  EnvironmentalSnapshot,
  HourlyForecastItem,
  LocationInfo,
  PollutantBreakdown,
} from "@/types/environment";
import { getAQIDetail, getWeatherConditionDescription } from "./aqi-standards";
import { computeCPCBSeriesPointAqi } from "./cpcb-aqi";
import { fetchAirQualityData, fetchWeatherData } from "./open-meteo-client";

interface CacheEntry {
  snapshot: EnvironmentalSnapshot;
  cachedAt: number;
}

const memoryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes per architecture spec
const MAX_CACHE_ENTRIES = 100;

function setCachedSnapshot(cacheKey: string, snapshot: EnvironmentalSnapshot): void {
  const now = Date.now();
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    for (const [k, entry] of memoryCache.entries()) {
      if (now - entry.cachedAt >= CACHE_TTL_MS) {
        memoryCache.delete(k);
      }
    }
    while (memoryCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = memoryCache.keys().next().value;
      if (!oldestKey) break;
      memoryCache.delete(oldestKey);
    }
  }
  memoryCache.set(cacheKey, { snapshot, cachedAt: now });
}

export function getCacheKey(lat: number, lon: number, standard: AQIStandard): string {
  return `${lat.toFixed(3)}_${lon.toFixed(3)}_${standard}`;
}

/**
 * Realistic late-November North India winter smog fallback dataset.
 * Used transparently ("Sample data") when upstream APIs are unavailable.
 */
export function generateRealisticDemoSnapshot(
  location: LocationInfo,
  standard: AQIStandard = "CPCB",
  referenceDate?: Date
): EnvironmentalSnapshot {
  const now = referenceDate ? new Date(referenceDate) : new Date();
  const currentHour = now.getHours();
  const nameLower = location.name.toLowerCase();

  // Baseline winter PM2.5 tuned to city climate in late November
  const isDelhiNCR =
    nameLower.includes("delhi") ||
    nameLower.includes("noida") ||
    nameLower.includes("gurugram") ||
    nameLower.includes("ghaziabad");
  const isBengaluru = nameLower.includes("bengaluru") || nameLower.includes("bangalore");
  const isCoastal = nameLower.includes("mumbai") || nameLower.includes("chennai");

  // New Delhi target: ~360 Very Poor AQI (~200 ug/m3 PM2.5), ~22C afternoon / ~14C night, low wind
  const baselinePm25 = isDelhiNCR ? 196 : isBengaluru ? 36 : isCoastal ? 72 : 94;
  const baselineDayTemp = isDelhiNCR ? 22 : isBengaluru ? 25 : isCoastal ? 29 : 23;
  const baselineWind = isDelhiNCR ? 4 : isBengaluru ? 12 : isCoastal ? 14 : 6;

  // Build a -7..23 (31-hour) sequence so index 7..30 (hours 0..23) has full 8-hour trailing O3 & CO history
  const syntheticSeries = Array.from({ length: 31 }, (_, sIdx) => {
    const offset = sIdx - 7;
    const timeDate = new Date(now);
    timeDate.setHours(currentHour + offset, 0, 0, 0);
    const hourOfDay = timeDate.getHours();

    // Cold winter ground inversion peaks at 06:00-09:30 and 20:00-23:30; midday dips cleanest
    const diurnalFactor =
      (hourOfDay >= 6 && hourOfDay <= 9) || (hourOfDay >= 20 && hourOfDay <= 23)
        ? 1.18
        : hourOfDay >= 13 && hourOfDay <= 16
        ? 0.66
        : hourOfDay >= 10 && hourOfDay <= 12
        ? 0.85
        : 1.02;

    const pm2_5 = Math.round((baselinePm25 * diurnalFactor + ((hourOfDay + Math.abs(offset)) % 3) * 2.2) * 10) / 10;
    const pm10 = Math.round((pm2_5 * 1.72 + 12) * 10) / 10;
    const no2 = Math.round((isDelhiNCR ? 64 : 34) * diurnalFactor * 10) / 10;
    const o3 = Math.round((hourOfDay >= 12 && hourOfDay <= 16 ? 56 : 26) * 10) / 10;
    const so2 = Math.round((isDelhiNCR ? 19 : 11) * diurnalFactor * 10) / 10;
    const co = Math.round((isDelhiNCR ? 1450 : 620) * diurnalFactor);

    return { timeDate, hourOfDay, pm2_5, pm10, no2, o3, so2, co };
  });

  const seriesInputs = {
    pm2_5: syntheticSeries.map((s) => s.pm2_5),
    pm10: syntheticSeries.map((s) => s.pm10),
    no2: syntheticSeries.map((s) => s.no2),
    so2: syntheticSeries.map((s) => s.so2),
    o3: syntheticSeries.map((s) => s.o3),
    coUgM3: syntheticSeries.map((s) => s.co),
  };

  const hourlyForecast: HourlyForecastItem[] = [];
  for (let i = 0; i < 24; i++) {
    const sIdx = i + 7;
    const slotRaw = syntheticSeries[sIdx];
    const { timeDate, hourOfDay, pm2_5, pm10, no2, o3, so2, co } = slotRaw;

    const cpcb = computeCPCBSeriesPointAqi(seriesInputs, sIdx);

    const calculatedUsAqi = Math.min(500, Math.round(pm2_5 * 1.45 + 45));
    const calculatedEuAqi = Math.min(120, Math.round(pm2_5 * 0.52 + 18));

    // Late-November realistic temperature curve (peak ~22C around 14:00, ~13-14C dawn)
    const tempOffset = -Math.cos(((hourOfDay - 3) / 24) * Math.PI * 2) * 4.5;
    const tempC = Math.round((baselineDayTemp - 4 + tempOffset) * 10) / 10;
    const humidity = Math.round(
      Math.min(92, Math.max(38, (isDelhiNCR ? 68 : 56) - tempOffset * 3.2))
    );
    const windSpeed =
      Math.round(
        Math.max(2, baselineWind + (hourOfDay >= 13 && hourOfDay <= 16 ? 4 : -1)) * 10
      ) / 10;

    hourlyForecast.push({
      time: timeDate.toISOString(),
      cpcbAqi: Math.round(cpcb.aqi),
      usAqi: Math.round(calculatedUsAqi),
      europeanAqi: Math.round(calculatedEuAqi),
      pm2_5,
      pm10,
      o3,
      o3_8h: cpcb.o3_8hAvg !== null ? Math.round(cpcb.o3_8hAvg * 10) / 10 : null,
      co,
      co_8h: cpcb.coUgM3_8hAvg !== null ? Math.round(cpcb.coUgM3_8hAvg) : null,
      no2,
      so2,
      dominantPollutant: cpcb.dominantPollutant,
      temperatureC: tempC,
      relativeHumidity: humidity,
      windSpeedKmh: windSpeed,
      weatherCode: isDelhiNCR ? 45 : 2,
    });
  }

  const currentSlot = hourlyForecast[0];
  const aqiValue = Math.round(
    standard === "CPCB"
      ? currentSlot.cpcbAqi ?? 360
      : standard === "US"
      ? currentSlot.usAqi
      : currentSlot.europeanAqi
  );
  const categoryDetail = getAQIDetail(aqiValue, standard);

  const pollutants: PollutantBreakdown = {
    pm2_5: { value: currentSlot.pm2_5, unit: "µg/m³", displayName: "PM2.5 Fine Particles" },
    pm10: { value: currentSlot.pm10, unit: "µg/m³", displayName: "PM10 Inhalable Dust" },
    carbon_monoxide: {
      value: isDelhiNCR ? 1450 : 620,
      unit: "µg/m³",
      displayName: "Carbon Monoxide (CO)",
    },
    nitrogen_dioxide: {
      value: isDelhiNCR ? 64 : 34,
      unit: "µg/m³",
      displayName: "Nitrogen Dioxide (NO₂)",
    },
    sulphur_dioxide: {
      value: isDelhiNCR ? 19 : 11,
      unit: "µg/m³",
      displayName: "Sulphur Dioxide (SO₂)",
    },
    ozone: { value: 42, unit: "µg/m³", displayName: "Ground-Level Ozone (O₃)" },
    us_aqi: currentSlot.usAqi,
    european_aqi: currentSlot.europeanAqi,
    cpcb_aqi: currentSlot.cpcbAqi,
  };

  const baseWeatherDesc = isDelhiNCR
    ? "Dense smog, low wind"
    : isCoastal
    ? "Humid coastal haze"
    : isBengaluru
    ? "Mild winter breeze"
    : "Winter mist & street haze";
  const resolvedWeatherCond = getWeatherConditionDescription(
    isDelhiNCR ? 45 : 2,
    currentSlot.pm2_5,
    currentSlot.cpcbAqi ?? aqiValue,
    "CPCB"
  );

  const weather: CurrentWeather = {
    temperatureC: isDelhiNCR ? 22 : currentSlot.temperatureC,
    relativeHumidity: isDelhiNCR ? 68 : currentSlot.relativeHumidity,
    precipitationMm: 0,
    windSpeedKmh: isDelhiNCR ? 4.2 : currentSlot.windSpeedKmh,
    windDirectionDeg: 310,
    weatherCode: isDelhiNCR ? 45 : 2,
    conditionDescription:
      (currentSlot.cpcbAqi ?? 0) > 100 || currentSlot.pm2_5 > 60
        ? baseWeatherDesc.toLowerCase().includes("smog") || baseWeatherDesc.toLowerCase().includes("haze")
          ? baseWeatherDesc
          : resolvedWeatherCond
        : baseWeatherDesc,
  };

  return {
    location,
    observedAt: now.toISOString(),
    provider: "Sample/Fallback",
    aqi: aqiValue,
    aqiStandard: standard,
    category: categoryDetail.category,
    dominantPollutant: standard === "CPCB" ? currentSlot.dominantPollutant || "PM2.5" : "PM2.5",
    pollutants,
    weather,
    hourlyForecast,
    dataFreshness: "Simulated Demo",
    isDemo: true,
  };
}

export async function getEnvironmentalSnapshot(
  location: LocationInfo,
  standard: AQIStandard = "CPCB",
  forceFresh: boolean = false
): Promise<EnvironmentalSnapshot> {
  const cacheKey = getCacheKey(location.latitude, location.longitude, standard);

  if (!forceFresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
      return {
        ...cached.snapshot,
        dataFreshness: "Cached",
      };
    }
  }

  const [airRes, weatherRes] = await Promise.all([
    fetchAirQualityData(location.latitude, location.longitude),
    fetchWeatherData(location.latitude, location.longitude),
  ]);

  if (!airRes || !airRes.hourly || !airRes.hourly.time || airRes.hourly.time.length === 0) {
    console.warn("Live Open-Meteo failed; serving late-November winter smog sample data");
    const demo = generateRealisticDemoSnapshot(location, standard);
    setCachedSnapshot(cacheKey, demo);
    return demo;
  }

  // Align Open-Meteo `timezone=auto` local hour strings using returned utc_offset_seconds
  const utcOffsetSec = airRes.utc_offset_seconds ?? 19800; // Default India (+05:30)
  const localNowIsoHour = new Date(Date.now() + utcOffsetSec * 1000).toISOString().slice(0, 13);
  let currentIndex = airRes.hourly.time.findIndex((t) => t.startsWith(localNowIsoHour));
  if (currentIndex === -1) currentIndex = 0;

  const weatherIndexByTime = new Map<string, number>();
  if (weatherRes?.hourly?.time) {
    weatherRes.hourly.time.forEach((t, idx) => weatherIndexByTime.set(t, idx));
  }

  const hourlyForecast: HourlyForecastItem[] = [];
  const maxHours = Math.min(24, airRes.hourly.time.length - currentIndex);
  const airSeriesInputs = {
    pm2_5: airRes.hourly.pm2_5,
    pm10: airRes.hourly.pm10,
    no2: airRes.hourly.nitrogen_dioxide,
    so2: airRes.hourly.sulphur_dioxide,
    o3: airRes.hourly.ozone,
    coUgM3: airRes.hourly.carbon_monoxide,
  };

  for (let i = 0; i < maxHours; i++) {
    const idx = currentIndex + i;
    const timeStr = airRes.hourly.time[idx];
    const wIdx = weatherIndexByTime.get(timeStr) ?? idx;
    const pm2_5 = airRes.hourly.pm2_5[idx] ?? 25;
    const pm10 = airRes.hourly.pm10[idx] ?? 45;
    const no2 = airRes.hourly.nitrogen_dioxide?.[idx] ?? null;
    const so2 = airRes.hourly.sulphur_dioxide?.[idx] ?? null;
    const co = airRes.hourly.carbon_monoxide?.[idx] ?? null;
    const o3 = airRes.hourly.ozone?.[idx] ?? null;

    // CPCB O3 and CO sub-indices use 8-hour trailing rolling averages; PM/NO2/SO2 use slot concentrations
    const cpcbRes = computeCPCBSeriesPointAqi(airSeriesInputs, idx);
    const usAqi = Math.round(airRes.hourly.us_aqi?.[idx] ?? pm2_5 * 2.5);
    const euAqi = Math.round(airRes.hourly.european_aqi?.[idx] ?? Math.min(100, pm2_5 * 0.9));

    const temp = weatherRes?.hourly?.temperature_2m?.[wIdx] ?? 22;
    const rh = weatherRes?.hourly?.relative_humidity_2m?.[wIdx] ?? 58;
    const wind = weatherRes?.hourly?.wind_speed_10m?.[wIdx] ?? 8;
    const code = weatherRes?.hourly?.weather_code?.[wIdx] ?? 1;

    hourlyForecast.push({
      time: timeStr,
      cpcbAqi: Math.round(cpcbRes.aqi),
      usAqi,
      europeanAqi: euAqi,
      pm2_5: Math.round(pm2_5 * 10) / 10,
      pm10: Math.round(pm10 * 10) / 10,
      o3,
      o3_8h: cpcbRes.o3_8hAvg !== null ? Math.round(cpcbRes.o3_8hAvg * 10) / 10 : null,
      co,
      co_8h: cpcbRes.coUgM3_8hAvg !== null ? Math.round(cpcbRes.coUgM3_8hAvg) : null,
      no2,
      so2,
      dominantPollutant: cpcbRes.dominantPollutant,
      temperatureC: Math.round(temp * 10) / 10,
      relativeHumidity: Math.round(rh),
      windSpeedKmh: Math.round(wind * 10) / 10,
      weatherCode: code,
    });
  }

  const firstSlot = hourlyForecast[0];
  const curPm25 = firstSlot?.pm2_5 ?? Math.round((airRes.hourly.pm2_5[currentIndex] ?? 25) * 10) / 10;
  const curPm10 = firstSlot?.pm10 ?? Math.round((airRes.hourly.pm10[currentIndex] ?? 45) * 10) / 10;
  const curCO = airRes.hourly.carbon_monoxide[currentIndex] ?? 380;
  const curNO2 = airRes.hourly.nitrogen_dioxide[currentIndex] ?? 28;
  const curSO2 = airRes.hourly.sulphur_dioxide[currentIndex] ?? 10;
  const curO3 = airRes.hourly.ozone[currentIndex] ?? 45;

  const curCPCB = computeCPCBSeriesPointAqi(airSeriesInputs, currentIndex);

  const currentUsAqi = firstSlot?.usAqi ?? Math.round(airRes.hourly.us_aqi?.[currentIndex] ?? curPm25 * 2.5);
  const currentEuAqi =
    firstSlot?.europeanAqi ??
    Math.round(airRes.hourly.european_aqi?.[currentIndex] ?? Math.min(100, curPm25 * 0.9));

  const resolvedAqi = Math.round(
    standard === "CPCB" ? (firstSlot?.cpcbAqi ?? curCPCB.aqi) : standard === "US" ? currentUsAqi : currentEuAqi
  );
  const categoryDetail = getAQIDetail(resolvedAqi, standard);

  const curDust = airRes.hourly.dust?.[currentIndex] ?? null;
  const curAod = airRes.hourly.aerosol_optical_depth?.[currentIndex] ?? null;
  const curUvAq = airRes.hourly.uv_index?.[currentIndex] ?? null;

  const pollutants: PollutantBreakdown = {
    pm2_5: { value: curPm25, unit: "µg/m³", displayName: "PM2.5 Fine Particles" },
    pm10: { value: curPm10, unit: "µg/m³", displayName: "PM10 Inhalable Dust" },
    carbon_monoxide: { value: curCO, unit: "µg/m³", displayName: "Carbon Monoxide (CO)" },
    nitrogen_dioxide: { value: curNO2, unit: "µg/m³", displayName: "Nitrogen Dioxide (NO₂)" },
    sulphur_dioxide: { value: curSO2, unit: "µg/m³", displayName: "Sulphur Dioxide (SO₂)" },
    ozone: { value: curO3, unit: "µg/m³", displayName: "Ground-Level Ozone (O₃)" },
    dust: curDust,
    aerosol_optical_depth: curAod,
    us_aqi: currentUsAqi,
    european_aqi: currentEuAqi,
    cpcb_aqi: firstSlot?.cpcbAqi ?? Math.round(curCPCB.aqi),
  };

  const weatherCode = weatherRes?.current?.weather_code ?? 1;
  const weather: CurrentWeather = {
    temperatureC: weatherRes?.current?.temperature_2m ?? 22,
    apparentTemperatureC: weatherRes?.current?.apparent_temperature,
    surfacePressureHpa: weatherRes?.current?.surface_pressure,
    uvIndex: weatherRes?.current?.uv_index ?? (curUvAq ?? undefined),
    relativeHumidity: weatherRes?.current?.relative_humidity_2m ?? 58,
    precipitationMm: weatherRes?.current?.precipitation ?? 0,
    windSpeedKmh: weatherRes?.current?.wind_speed_10m ?? 10,
    windDirectionDeg: weatherRes?.current?.wind_direction_10m ?? 180,
    weatherCode,
    conditionDescription: getWeatherConditionDescription(
      weatherCode,
      curPm25,
      Math.round(firstSlot?.cpcbAqi ?? curCPCB.aqi),
      "CPCB"
    ),
  };

  const snapshot: EnvironmentalSnapshot = {
    location,
    observedAt: new Date().toISOString(),
    provider: "Open-Meteo",
    aqi: resolvedAqi,
    aqiStandard: standard,
    category: categoryDetail.category,
    dominantPollutant: standard === "CPCB" ? curCPCB.dominantPollutant : "PM2.5",
    pollutants,
    weather,
    hourlyForecast,
    dataFreshness: "Live",
    isDemo: false,
  };

  setCachedSnapshot(cacheKey, snapshot);
  return snapshot;
}

import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  OutdoorWindowRecommendation,
} from "@/types/environment";
import { getAQIDetail } from "./aqi-standards";
import { computeCPCBNationalAqi, computeCPCBSeriesPointAqi } from "./cpcb-aqi";

interface ActivityProfile {
  name: string;
  ventilationRateFactor: number;
  maxRecommendedAQI: number;
}

const ACTIVITY_PROFILES: Record<string, ActivityProfile> = {
  running: { name: "Running / Cardio", ventilationRateFactor: 1.5, maxRecommendedAQI: 100 },
  cycling: { name: "Cycling", ventilationRateFactor: 1.4, maxRecommendedAQI: 100 },
  walking: { name: "Morning Walk", ventilationRateFactor: 1.0, maxRecommendedAQI: 150 },
  commuting: { name: "Outdoor Commute", ventilationRateFactor: 1.1, maxRecommendedAQI: 200 },
  errands: { name: "Daily Errands", ventilationRateFactor: 1.0, maxRecommendedAQI: 180 },
};

export function getSlotAqi(
  item: HourlyForecastItem,
  standard: EnvironmentalSnapshot["aqiStandard"] = "CPCB"
): number {
  if (standard === "CPCB") {
    if (item.cpcbAqi != null) return item.cpcbAqi;
    return Math.round(
      computeCPCBNationalAqi({
        pm2_5: item.pm2_5,
        pm10: item.pm10,
        no2: item.no2,
        so2: item.so2,
        o3: item.o3_8h ?? item.o3,
        coUgM3: item.co_8h ?? item.co,
      }).aqi
    );
  }
  if (standard === "EU") return item.europeanAqi;
  return item.usAqi;
}

/**
 * Resolves full CPCB AQI (max sub-index across PM2.5, PM10, NO2, SO2, and 8-hour rolling O3/CO)
 * for each hour in a forecast slice.
 */
export function getForecastCpcbAqis(forecast: HourlyForecastItem[]): number[] {
  const o3Series = forecast.map((f) => f.o3 ?? f.o3_8h ?? null);
  const coSeries = forecast.map((f) => f.co ?? f.co_8h ?? null);
  const pm25Series = forecast.map((f) => f.pm2_5);
  const pm10Series = forecast.map((f) => f.pm10);
  const no2Series = forecast.map((f) => f.no2 ?? null);
  const so2Series = forecast.map((f) => f.so2 ?? null);

  return forecast.map((item, idx) => {
    const hasRawPollutants =
      item.o3 != null || item.co != null || item.no2 != null || item.so2 != null;
    if (
      item.cpcbAqi != null &&
      (!hasRawPollutants || item.o3_8h != null || item.co_8h != null)
    ) {
      return item.cpcbAqi;
    }
    const res = computeCPCBSeriesPointAqi(
      {
        pm2_5: pm25Series,
        pm10: pm10Series,
        no2: no2Series,
        so2: so2Series,
        o3: o3Series,
        coUgM3: coSeries,
      },
      idx
    );
    return Math.round(res.aqi);
  });
}

export function calculateOutdoorFitness(
  item: HourlyForecastItem,
  activity: string = "running",
  standard: EnvironmentalSnapshot["aqiStandard"] = "US"
): number {
  const profile = ACTIVITY_PROFILES[activity.toLowerCase()] || ACTIVITY_PROFILES.running;
  const rawAqi = getSlotAqi(item, standard);
  const effectiveAqi = rawAqi * (1 + (profile.ventilationRateFactor - 1) * 0.25);

  const aqiScore = Math.max(0, 100 - (effectiveAqi / 300) * 100);

  let tempPenalty = 0;
  if (item.temperatureC > 34) {
    tempPenalty = Math.min(25, (item.temperatureC - 34) * 3);
  } else if (item.temperatureC < 10) {
    tempPenalty = Math.min(20, (10 - item.temperatureC) * 2.5);
  }

  let windPenalty = 0;
  if (item.windSpeedKmh < 3) {
    windPenalty = 8;
  } else if (item.windSpeedKmh > 30) {
    windPenalty = 15;
  }

  const finalScore = Math.round(
    Math.max(0, Math.min(100, aqiScore * 0.75 - tempPenalty - windPenalty + 25))
  );
  return finalScore;
}

export interface BestWindowResult {
  suggestedWindow: string;
  bestStartIndex: number;
  bestEndIndex: number;
  chartStartLabel: string;
  chartEndLabel: string;
  forecastAqi: number;
  allWindowsPoor: boolean;
  primaryConcern: string;
  reasoning: string;
}

function formatHourTick(d: Date): string {
  return d
    .toLocaleTimeString("en-IN", { hour: "numeric", hour12: true })
    .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}

function formatWindowTime(d: Date): string {
  return d
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}

/**
 * Single source of truth for the Best Outdoor Window across landing pill, charts,
 * Today glance bar, Daily Plan, Indoor Care, Society brief, and AI Coach.
 * Selects the contiguous >=1h (2-hour preferred) daytime (07:00–19:00) window
 * with the lowest average AQI across the 24-hour forecast.
 */
export function getBestWindow(snapshot: EnvironmentalSnapshot): BestWindowResult {
  const forecast = snapshot.hourlyForecast.slice(0, 24);
  const standard = snapshot.aqiStandard || "CPCB";

  if (forecast.length === 0) {
    const fallbackAqi = Math.round(snapshot.aqi);
    return {
      suggestedWindow: "1:00 PM – 3:00 PM",
      bestStartIndex: 0,
      bestEndIndex: 0,
      chartStartLabel: "1 PM",
      chartEndLabel: "3 PM",
      forecastAqi: fallbackAqi,
      allWindowsPoor: fallbackAqi > 150,
      primaryConcern: fallbackAqi > 200 ? "Dense particulate smog (PM2.5 & PM10)" : "Moderate particle load",
      reasoning:
        fallbackAqi > 150
          ? `Pollution levels exceed recommended comfort limits (${fallbackAqi} AQI). Keep strenuous workouts indoors.`
          : "Midday thermal mixing between 1:00 PM – 3:00 PM offers comparatively cleaner daytime air.",
    };
  }

  let candidateIndices: number[] = [];
  forecast.forEach((item, index) => {
    const hour = new Date(item.time).getHours();
    // Require start hour in [7..18] when forming a 2h daytime window so end falls by 19:00
    if (hour >= 7 && hour <= 18) candidateIndices.push(index);
  });

  if (candidateIndices.length === 0) {
    candidateIndices = forecast.map((_, i) => i);
  }

  const fullCpcbAqis = getForecastCpcbAqis(forecast);
  const slotAqi = (idx: number) =>
    standard === "CPCB" ? fullCpcbAqis[idx] : getSlotAqi(forecast[idx], standard);

  let bestStartIndex = candidateIndices[0];
  let bestEndIndex = candidateIndices[0];
  let lowestAvgAqi = Infinity;

  for (let i = 0; i < candidateIndices.length; i++) {
    const idx1 = candidateIndices[i];
    const nextIdx = i + 1 < candidateIndices.length ? candidateIndices[i + 1] : -1;
    if (nextIdx === idx1 + 1) {
      const avgCpcb = (fullCpcbAqis[idx1] + fullCpcbAqis[nextIdx]) / 2;
      if (avgCpcb < lowestAvgAqi) {
        lowestAvgAqi = avgCpcb;
        bestStartIndex = idx1;
        bestEndIndex = nextIdx;
      }
    } else if (candidateIndices.length === 1 || lowestAvgAqi === Infinity) {
      const aqi1 = fullCpcbAqis[idx1];
      if (aqi1 < lowestAvgAqi) {
        lowestAvgAqi = aqi1;
        bestStartIndex = idx1;
        bestEndIndex = idx1;
      }
    }
  }

  const startDate = new Date(forecast[bestStartIndex].time);
  const endDatePlus1h = new Date(forecast[bestEndIndex].time);
  endDatePlus1h.setHours(endDatePlus1h.getHours() + 1);

  const avgBestAqi = Math.round(
    bestEndIndex > bestStartIndex
      ? (slotAqi(bestStartIndex) + slotAqi(bestEndIndex)) / 2
      : slotAqi(bestStartIndex)
  );

  const suggestedWindow = `${formatWindowTime(startDate)} – ${formatWindowTime(endDatePlus1h)}`;
  const allWindowsPoor = candidateIndices.every((idx) => slotAqi(idx) > 150);

  const primaryConcern =
    avgBestAqi > 300
      ? "Severe winter smog"
      : avgBestAqi > 200
      ? "High particulate smog (PM2.5 & PM10)"
      : avgBestAqi > 100
      ? "Elevated dust & morning haze"
      : "Favorable daytime dispersion";

  const reasoning = allWindowsPoor
    ? `Pollution levels exceed recommended comfort limits (${avgBestAqi} AQI) across today's window (${suggestedWindow}). Keep strenuous exercise indoors and protect sensitive members.`
    : `Between ${suggestedWindow}, forecast AQI dips to ${avgBestAqi} as afternoon warmth lifts trapped surface smog.`;

  return {
    suggestedWindow,
    bestStartIndex,
    bestEndIndex,
    chartStartLabel: formatHourTick(startDate),
    chartEndLabel: formatHourTick(endDatePlus1h),
    forecastAqi: avgBestAqi,
    allWindowsPoor,
    primaryConcern,
    reasoning,
  };
}

/**
 * Finds the contiguous daytime (>= 1 hr, 2-hr preferred) window between 07:00 and 19:00 local time
 * with the lowest average AQI, synchronized across pill & chart shading via getBestWindow.
 */
export function evaluateOutdoorWindows(
  snapshot: EnvironmentalSnapshot,
  activity: string = "running",
  preferredRange?: "morning" | "afternoon" | "evening" | "any"
): OutdoorWindowRecommendation {
  const forecast = snapshot.hourlyForecast.slice(0, 24);
  const profile = ACTIVITY_PROFILES[activity.toLowerCase()] || ACTIVITY_PROFILES.running;
  const standard = snapshot.aqiStandard || "CPCB";

  if (forecast.length === 0) {
    const canonical = getBestWindow(snapshot);
    const score = calculateOutdoorFitness(
      {
        time: snapshot.observedAt,
        cpcbAqi: standard === "CPCB" ? Math.round(snapshot.aqi) : snapshot.pollutants.cpcb_aqi ?? Math.round(snapshot.aqi),
        usAqi: snapshot.aqiStandard === "US" ? Math.round(snapshot.aqi) : Math.round(snapshot.aqi * 1.1),
        europeanAqi: snapshot.aqiStandard === "EU" ? Math.round(snapshot.aqi) : Math.round(snapshot.aqi * 0.35),
        pm2_5: snapshot.pollutants.pm2_5.value ?? 65,
        pm10: snapshot.pollutants.pm10.value ?? 110,
        temperatureC: snapshot.weather.temperatureC,
        relativeHumidity: snapshot.weather.relativeHumidity,
        windSpeedKmh: snapshot.weather.windSpeedKmh,
        weatherCode: snapshot.weather.weatherCode,
      },
      activity,
      standard
    );
    const allWindowsPoor = snapshot.aqi > profile.maxRecommendedAQI;
    return {
      activity: profile.name,
      timeRange: preferredRange ? preferredRange.toUpperCase() : "DAYTIME",
      suggestedWindow: canonical.suggestedWindow,
      score,
      forecastAqi: Math.round(snapshot.aqi),
      bestStartIndex: 0,
      bestEndIndex: 0,
      primaryConcern: canonical.primaryConcern,
      reasoning: allWindowsPoor
        ? `Pollution levels exceed recommended safety limits (AQI > ${profile.maxRecommendedAQI}). Keep workouts indoors.`
        : canonical.reasoning,
      confidence: "Medium",
      allWindowsPoor,
      hourlyFitness: [],
    };
  }

  const hourlyFitness = forecast.map((item) => {
    const slotAqi = getSlotAqi(item, standard);
    const score = calculateOutdoorFitness(item, activity, standard);
    const categoryDetail = getAQIDetail(slotAqi, standard);
    return {
      time: item.time,
      score,
      aqi: slotAqi,
      category: categoryDetail.category,
      isOptimal: false,
    };
  });

  // For default/any daytime selection, reuse exact indices from getBestWindow for 100% consistency
  let bestStartIndex: number;
  let bestEndIndex: number;
  let suggestedWindow: string;
  let avgBestAqi: number;
  let candidateIndices: number[] = [];

  if (!preferredRange || preferredRange === "any") {
    const canonical = getBestWindow(snapshot);
    bestStartIndex = canonical.bestStartIndex;
    bestEndIndex = canonical.bestEndIndex;
    suggestedWindow = canonical.suggestedWindow;
    avgBestAqi = canonical.forecastAqi;
    hourlyFitness.forEach((item, index) => {
      const hour = new Date(item.time).getHours();
      if (hour >= 7 && hour <= 18) candidateIndices.push(index);
    });
    if (candidateIndices.length === 0) candidateIndices = hourlyFitness.map((_, i) => i);
  } else {
    hourlyFitness.forEach((item, index) => {
      const hour = new Date(item.time).getHours();
      if (preferredRange === "morning" && hour >= 6 && hour < 12) candidateIndices.push(index);
      else if (preferredRange === "afternoon" && hour >= 12 && hour < 17) candidateIndices.push(index);
      else if (preferredRange === "evening" && hour >= 17 && hour <= 21) candidateIndices.push(index);
    });
    if (candidateIndices.length === 0) candidateIndices = hourlyFitness.map((_, i) => i);

    bestStartIndex = candidateIndices[0];
    bestEndIndex = candidateIndices[0];
    let lowestAvgAqi = Infinity;

    for (let i = 0; i < candidateIndices.length; i++) {
      const idx1 = candidateIndices[i];
      const nextIdx = i + 1 < candidateIndices.length ? candidateIndices[i + 1] : -1;
      if (nextIdx === idx1 + 1) {
        const avgAqi = (hourlyFitness[idx1].aqi + hourlyFitness[nextIdx].aqi) / 2;
        if (avgAqi < lowestAvgAqi) {
          lowestAvgAqi = avgAqi;
          bestStartIndex = idx1;
          bestEndIndex = nextIdx;
        }
      } else if (candidateIndices.length === 1 || lowestAvgAqi === Infinity) {
        const avgAqi = hourlyFitness[idx1].aqi;
        if (avgAqi < lowestAvgAqi) {
          lowestAvgAqi = avgAqi;
          bestStartIndex = idx1;
          bestEndIndex = idx1;
        }
      }
    }

    const startTime = new Date(hourlyFitness[bestStartIndex].time);
    const endTime = new Date(hourlyFitness[bestEndIndex].time);
    endTime.setHours(endTime.getHours() + 1);
    suggestedWindow = `${formatWindowTime(startTime)} – ${formatWindowTime(endTime)}`;
    avgBestAqi = Math.round(
      bestEndIndex > bestStartIndex
        ? (hourlyFitness[bestStartIndex].aqi + hourlyFitness[bestEndIndex].aqi) / 2
        : hourlyFitness[bestStartIndex].aqi
    );
  }

  for (let k = bestStartIndex; k <= bestEndIndex; k++) {
    if (hourlyFitness[k]) hourlyFitness[k].isOptimal = true;
  }

  const bestCompositeScore = Math.round(
    bestEndIndex > bestStartIndex
      ? (hourlyFitness[bestStartIndex].score + hourlyFitness[bestEndIndex].score) / 2
      : hourlyFitness[bestStartIndex].score
  );

  const allWindowsPoor = candidateIndices.every(
    (idx) => hourlyFitness[idx].aqi > profile.maxRecommendedAQI
  );

  let primaryConcern = "Moderate particle load";
  if (avgBestAqi > 300) {
    primaryConcern = "Severe winter smog (Very Poor / Severe CPCB)";
  } else if (avgBestAqi > 200) {
    primaryConcern = "High particulate smog (PM2.5 & PM10)";
  } else if (avgBestAqi > 100) {
    primaryConcern = "Elevated dust & morning haze";
  } else {
    primaryConcern = "Favorable daytime dispersion";
  }

  const reasoning = allWindowsPoor
    ? `Pollution levels exceed recommended safety limits (AQI > ${profile.maxRecommendedAQI}) across today's window (${avgBestAqi} AQI). Keep strenuous exercise indoors and shield sensitive family members.`
    : `Between ${suggestedWindow}, forecast AQI dips to ${avgBestAqi} as afternoon warmth lifts trapped ground smog.`;

  return {
    activity: profile.name,
    timeRange: preferredRange ? preferredRange.toUpperCase() : "DAYTIME",
    suggestedWindow,
    score: bestCompositeScore,
    forecastAqi: avgBestAqi,
    bestStartIndex,
    bestEndIndex,
    primaryConcern,
    reasoning,
    confidence: snapshot.isDemo ? "Medium" : "High",
    allWindowsPoor,
    hourlyFitness,
  };
}

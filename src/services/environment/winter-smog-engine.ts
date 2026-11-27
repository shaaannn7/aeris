import {
  EnvironmentalSnapshot,
  UserPreferences,
  WinterSmogAssessment,
} from "@/types/environment";
import { evaluateOutdoorWindows, getBestWindow } from "./outdoor-window-engine";
import { formatStandardName, getVentilationAdvice, toCpcbEquivalentAqi } from "./cpcb-aqi";
import { getAQIDetail } from "./aqi-standards";

export function assessWinterSmogAndCommunity(
  snapshot: EnvironmentalSnapshot,
  user?: Partial<UserPreferences>
): WinterSmogAssessment {
  const { aqi, aqiStandard, weather, pollutants, location } = snapshot;
  const normalizedAqi = toCpcbEquivalentAqi(aqi, aqiStandard, pollutants.cpcb_aqi);
  const roundedDisplayAqi = Math.round(aqi);
  const stdDetail = getAQIDetail(roundedDisplayAqi, aqiStandard);
  const stdName = formatStandardName(aqiStandard);
  const pm25 = pollutants.pm2_5.value ?? 35;
  const temp = weather.temperatureC;
  const wind = weather.windSpeedKmh;
  const humidity = weather.relativeHumidity;
  const focus = user?.householdFocus ?? "Family with Children";
  const householdSize = user?.householdSize ?? 4;

  // Atmospheric thermal inversion traps particulates when air is calm, humid, or cool
  const isCalmWind = wind < 8;
  const isCoolAir = temp <= 21;
  const isHumidTrapping = humidity >= 65;

  let severity: WinterSmogAssessment["severity"] = "Clear Dispersion";
  if (normalizedAqi > 200 || (normalizedAqi > 150 && isCalmWind)) {
    severity = "Severe Smog Inversion";
  } else if (normalizedAqi > 120 || (pm25 > 45 && isCalmWind)) {
    severity = "Elevated Urban Smog";
  } else if (normalizedAqi > 75 || (isCoolAir && isCalmWind && isHumidTrapping)) {
    severity = "Mild Evening Haze";
  }

  const bestWindow = getBestWindow(snapshot);
  void evaluateOutdoorWindows;
  const ventAdvice = getVentilationAdvice(normalizedAqi);

  let thermalExplanation = `Light ${Math.round(wind)} km/h airflow and ${Math.round(temp)}°C conditions are helping dilute street particulates in ${location.name}.`;
  if (severity === "Severe Smog Inversion") {
    thermalExplanation = `Cool ${Math.round(temp)}°C air, ${Math.round(humidity)}% humidity, and calm ${Math.round(wind)} km/h wind are capping winter smog particles (${pm25.toFixed(0)} µg/m³ PM2.5) near breathing height across ${location.name}.`;
  } else if (severity === "Elevated Urban Smog") {
    thermalExplanation = `Weak ${Math.round(wind)} km/h surface breeze allows urban tailpipe exhaust and fine dust to linger until midday sun lifts the boundary layer.`;
  } else if (severity === "Mild Evening Haze") {
    thermalExplanation = `Radiative cooling after sunset slows upward air mixing in ${location.name}, trapping evening road emissions near ground level.`;
  }

  let familyAdvisory = `${ventAdvice.shortAdvice} Plan family errands around ${bestWindow.suggestedWindow}.`;
  if (focus === "Family with Children") {
    familyAdvisory =
      severity === "Severe Smog Inversion" || severity === "Elevated Urban Smog"
        ? `Keep kids' play indoors today. ${ventAdvice.shortAdvice} Use snug N95/KF94 masks on school commutes.`
        : `Schedule school park play or cycling during ${bestWindow.suggestedWindow}. ${ventAdvice.shortAdvice}`;
  } else if (focus === "Seniors & Respiratory Care") {
    familyAdvisory =
      severity === "Severe Smog Inversion" || severity === "Elevated Urban Smog"
        ? `Delay early-morning walks for older family members until ${bestWindow.suggestedWindow}. ${ventAdvice.shortAdvice}`
        : `Gentle outdoor strolls work best around ${bestWindow.suggestedWindow}. ${ventAdvice.shortAdvice}`;
  } else if (focus === "Neighborhood / Community Hub") {
    familyAdvisory = `Share today's ${bestWindow.suggestedWindow} window with residents and coordinate shared school carpools. ${ventAdvice.shortAdvice}`;
  }

  const communityActionTip =
    severity === "Severe Smog Inversion" || severity === "Elevated Urban Smog"
      ? `Avoid dry-leaf or waste burning, skip engine idling at school gates, and carpool with neighbors to trim immediate neighborhood PM2.5.`
      : `Organize a 3-family transit or cycle club this week—even small carpool swaps lower street-level NO₂ along neighborhood routes.`;

  const directChoiceImpact =
    householdSize > 1
      ? `Shifting even one school or work trip to shared transit + sealing windows cuts your ${householdSize}-person home's peak PM2.5 inhalation by up to 60% and removes ~2 kg local tailpipe CO₂e.`
      : `Shifting today's trip to metro/walking and timing ventilation cuts your personal PM2.5 exposure sharply while avoiding tailpipe emissions along busy streets.`;

  const shareableBulletin = [
    `AERIS Smog & Clean Air Advisory — ${location.name}`,
    `Current Air: ${stdName} ${roundedDisplayAqi} (${stdDetail.label}) • PM2.5 ${pm25.toFixed(1)} µg/m³`,
    `Status: ${severity}`,
    `Safest Outdoor Window: ${bestWindow.suggestedWindow}`,
    `Family Action: ${familyAdvisory}`,
    `Community Swap: ${communityActionTip}`,
  ].join("\n");

  return {
    severity,
    isWinterSmogAlert: severity === "Severe Smog Inversion" || severity === "Elevated Urban Smog",
    thermalExplanation,
    familyAdvisory,
    communityActionTip,
    directChoiceImpact,
    bestOutdoorWindow: bestWindow.suggestedWindow,
    shareableBulletin,
  };
}

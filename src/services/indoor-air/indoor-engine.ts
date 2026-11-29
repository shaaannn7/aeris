import { IndoorGuidanceResult, IndoorHackItem, IndoorRoomAssessment } from "@/types/environment";

export const INDOOR_AIR_HACKS: IndoorHackItem[] = [
  {
    id: "hack-corsi-rosenthal",
    category: "DIY & Sealing",
    title: "DIY Box-Fan Filter (Corsi-Rosenthal Hack)",
    costLabel: "Low-Cost DIY (~₹1,500–2,000)",
    howTo:
      "Tape a high-MERV pleated filter or replacement cylindrical HEPA cartridge securely over the intake of a standard table or box fan using painter's tape with zero edge gaps.",
    directImpact:
      "Delivers rapid whole-room particulate capture on a fraction of commercial purifier budgets—ideal when multiple family bedrooms need clean air during severe winter smog.",
    smogPriority: true,
  },
  {
    id: "hack-damp-mop",
    category: "Zero Cost",
    title: "Wet-Mop & Damp-Cloth Instead of Dry Sweeping",
    costLabel: "Free",
    howTo:
      "Swap morning dry broom sweeping and feather dusting for a damp microfiber mop or wet cloth wipe-down, keeping exhaust fans off while settling dust is lifted.",
    directImpact:
      "Stops heavy PM10 road dust from exploding back up to children's breathing height for 3+ hours—immediately cutting coughing triggers indoors.",
    smogPriority: true,
  },
  {
    id: "hack-window-draft-seal",
    category: "Zero Cost",
    title: "Rolled Damp Towel & Weatherstrip Window Gap Seal",
    costLabel: "Free / Household Item",
    howTo:
      "Press tightly rolled damp bath towels along the bottom gaps of leaky balcony doors and sliding aluminium frames between 6:00 PM and 10:30 AM inversion peaks.",
    directImpact:
      "Cuts cold outdoor winter smog seepage by up to ~35–45% overnight and helps existing room purifiers hold AQI below safe indoor targets without straining.",
    smogPriority: true,
  },
  {
    id: "hack-kitchen-preexhaust",
    category: "Kitchen & Habits",
    title: "Pre-Exhaust 5 Minutes Before Cooking + Lid Cover",
    costLabel: "Free",
    howTo:
      "Switch on the kitchen chimney or window exhaust 5 minutes before heating oil or tadka, cook on mid-burners, and keep lids partially closed to contain steam plumes.",
    directImpact:
      "Prevents unvented gas and oil aerosols from pushing kitchen and living-room PM2.5 past 300 µg/m³ during stagnant evening air.",
    smogPriority: true,
  },
  {
    id: "hack-smokeless-evenings",
    category: "Kitchen & Habits",
    title: "Go 100% Combustion-Free Indoors After Dusk",
    costLabel: "Free",
    howTo:
      "Replace mosquito coils, incense sticks, dhoop, and scented paraffin candles with physical window mesh screens, liquid plug-in repellents, or electric oil warmers.",
    directImpact:
      "Eliminates the particulate equivalent of dozens of cigarettes inside closed winter bedrooms where pollutants have nowhere to disperse.",
    smogPriority: true,
  },
  {
    id: "hack-humidity-balance",
    category: "DIY & Sealing",
    title: "Keep Indoor Humidity Balanced (40–55%)",
    costLabel: "Free",
    howTo:
      "In ultra-dry winter heating, place a wide clean bowl of water away from electronics; if clammy, run brief midday cross-breeze ventilation and wipe condensation sills.",
    directImpact:
      "Protects delicate throat and nasal mucosal barriers against irritating PM2.5 particles without promoting mold spore buildup.",
    smogPriority: false,
  },
];

export function getTailoredIndoorHacks(
  assessment: IndoorRoomAssessment,
  outdoorAqi: number = 120
): IndoorHackItem[] {
  return [...INDOOR_AIR_HACKS].sort((a, b) => {
    const scoreA =
      (outdoorAqi > 150 && a.smogPriority ? 3 : 0) +
      (!assessment.hasAirPurifier && a.id === "hack-corsi-rosenthal" ? 4 : 0) +
      (assessment.roadProximity === "Near busy arterial road" && a.id === "hack-window-draft-seal"
        ? 3
        : 0) +
      (assessment.indoorSmokeSources && a.id === "hack-smokeless-evenings" ? 4 : 0) +
      (assessment.roomType === "Kitchen" && a.id === "hack-kitchen-preexhaust" ? 4 : 0);
    const scoreB =
      (outdoorAqi > 150 && b.smogPriority ? 3 : 0) +
      (!assessment.hasAirPurifier && b.id === "hack-corsi-rosenthal" ? 4 : 0) +
      (assessment.roadProximity === "Near busy arterial road" && b.id === "hack-window-draft-seal"
        ? 3
        : 0) +
      (assessment.indoorSmokeSources && b.id === "hack-smokeless-evenings" ? 4 : 0) +
      (assessment.roomType === "Kitchen" && b.id === "hack-kitchen-preexhaust" ? 4 : 0);
    return scoreB - scoreA;
  });
}

export function calculateIndoorGuidance(
  assessment: IndoorRoomAssessment,
  outdoorCpcbEquivalentAqi: number = 120,
  bestWindowLabel: string = "1:00 PM – 3:00 PM"
): IndoorGuidanceResult {
  const roomVolumeM3 =
    Math.round(assessment.roomAreaSqMeters * assessment.ceilingHeightMeters * 10) / 10;

  // Recommended CADR based on 5 Air Changes per Hour (ACH) for allergy/asthma relief
  // Formula: Room Volume (m3) * 5 ACH
  const recommendedCADR = Math.round(roomVolumeM3 * 5);

  let optimalVentilationWindow = bestWindowLabel;
  let ventilationWarning = "";

  if (outdoorCpcbEquivalentAqi > 200) {
    optimalVentilationWindow = "Do not open windows";
    ventilationWarning =
      "CRITICAL: Outdoor AQI is currently in the Very Unhealthy/Hazardous range (> 200 Poor/Very Poor/Severe). Keep windows closed, run purifier, seal gaps. Do not ventilate.";
  } else if (outdoorCpcbEquivalentAqi > 100) {
    optimalVentilationWindow = `${bestWindowLabel} (Brief airing only)`;
    ventilationWarning = `Brief airing only in the best window (${bestWindowLabel}); keep sensitive members inside. Seal street-facing frames outside peak afternoon dispersion.`;
  } else {
    optimalVentilationWindow = `${bestWindowLabel} (~15 min cross-breeze)`;
    ventilationWarning =
      "Ventilate: open windows for cross-breeze ~15 min to naturally flush indoor CO2 and kitchen moisture.";
  }

  const recommendations: IndoorGuidanceResult["recommendations"] = [];

  // Purifier & CADR advice
  if (!assessment.hasAirPurifier) {
    recommendations.push({
      title: `Install Air Purifier with at least ${recommendedCADR} m³/h CADR`,
      details: `For your ${assessment.roomAreaSqMeters} m² ${assessment.roomType} (volume ~${roomVolumeM3} m³), an air cleaner needs a rated Clean Air Delivery Rate (CADR) of ${recommendedCADR} m³/h to complete 5 full air changes per hour.`,
      importance: "High",
    });
  } else {
    recommendations.push({
      title: "Purifier Placement & Airflow Dynamics",
      details:
        "Place the air purifier in the central breathing zone, at least 45 cm (1.5 ft) away from walls or curtains. Avoid tucking it into corners or behind dressers.",
      importance: "Medium",
    });
  }

  // Cooking fuel & kitchen advice
  if (assessment.cookingFuel === "Solid Fuel / Wood") {
    recommendations.push({
      title: "Urgent: Eliminate Solid Fuel Combustion Indoors",
      details:
        "Biomass/wood combustion generates dangerous levels of PM2.5, carbon monoxide, and polycyclic aromatic hydrocarbons. Switch to clean induction or LPG immediately, and install dedicated exterior chimneys.",
      importance: "High",
    });
  }

  // Road proximity advice
  if (assessment.roadProximity === "Near busy arterial road") {
    recommendations.push({
      title: "Seal Road-Facing Windows with Weatherstripping",
      details:
        "Vehicular black carbon and tire-wear ultrafine particles constantly infiltrate road-facing facades. Install foam weather seals on sliding windows and keep street-facing windows shut during 8-11 AM and 6-9 PM traffic peaks.",
      importance: "High",
    });
  }

  // Indoor smoke sources (incense, dhoop, mosquito coils, cigarettes)
  if (assessment.indoorSmokeSources) {
    recommendations.push({
      title: "Replace Incense & Mosquito Coils with Smokeless Alternatives",
      details:
        "A single burning mosquito coil releases as much particulate matter as 75-100 cigarettes. Use liquid vaporizers, fine window mesh screens, and essential oil diffusers without combustion.",
      importance: "High",
    });
  }

  // Dust management
  recommendations.push({
    title: "Adopt Damp-Cloth Mopping over Dry Sweeping",
    details:
      "Traditional dry broom sweeping resuspends coarse PM10 dust back into the air for up to 3 hours. Use a damp microfiber mop to permanently trap settling floor dust.",
    importance: "Medium",
  });

  recommendations.push({
    title: "Check N95/FFP2 fit & skip houseplants as smog purifiers",
    details:
      "Pinch the nose bridge clip firmly when stepping out so smog doesn't leak around gaps. Do not rely on indoor potted plants for PM2.5 filtration—studies show houseplants remove well under 2% of room fine dust at household density.",
    importance: "Medium",
  });

  return {
    roomVolumeM3,
    recommendedCADR,
    optimalVentilationWindow,
    ventilationWarning,
    purifierPlacementTip:
      "Keep intake vents clear and align the purified exhaust stream towards the occupied seating or sleeping zone.",
    filterMaintenanceAdvice:
      "Vacuum the washable pre-filter every 2 to 3 weeks. Replace the primary HEPA filter every 6 to 12 months, especially after severe winter smog seasons.",
    recommendations,
  };
}

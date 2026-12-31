import { SustainableActionItem } from "@/types/environment";

export const SUSTAINABLE_ACTIONS: SustainableActionItem[] = [
  {
    id: "act-transit-metro",
    category: "Transportation",
    title: "Commute via Metro / Rail instead of Solo Car",
    description:
      "Replace a personal gasoline car drive with modern electrified metro or commuter train.",
    baseline: "Private petrol car @ 0.170 kg CO₂e / km",
    alternative: "Electric Metro @ 0.030 kg CO₂e / passenger-km",
    emissionFactorKgCO2e: 0.14, // 0.14 kg CO2e saved per km
    quantityUnit: "km traveled",
    defaultQuantity: 15,
    estimatedSavingsKgCO2e: 2.1,
    difficulty: "Easy",
    timeRequirement: "Similar to road traffic in peak hours",
    assumptions:
      "Based on Indian Central Pollution Control Board & DEFRA passenger transport emission factors.",
    directAirImpact:
      "Eliminates street-level tailpipe NO₂ and brake-dust PM2.5 along congested commuter corridors.",
    familyBenefit:
      "Cuts direct commuter exposure while reducing traffic buildup outside schools and homes.",
    winterSmogRelevant: true,
    tailoredForCommutes: ["Car / Cab", "Metro / Train", "Bus"],
  },
  {
    id: "act-transit-school-carpool",
    category: "Transportation",
    title: "Run a Shared School or Neighborhood Carpool",
    description:
      "Coordinate morning school runs or grocery errands with 2 neighboring families instead of 3 separate vehicles.",
    baseline: "3 individual petrol vehicles idling at school / market gates",
    alternative: "1 coordinated multi-family carpool chain",
    emissionFactorKgCO2e: 0.12,
    quantityUnit: "shared km",
    defaultQuantity: 10,
    estimatedSavingsKgCO2e: 1.2,
    difficulty: "Easy",
    timeRequirement: "WhatsApp coordination once a week",
    assumptions:
      "Removes two redundant urban internal combustion trips per run, saving ~0.12 kg CO₂e per shared km.",
    directAirImpact:
      "Cuts curbside vehicle idling fumes right where children wait outdoors during winter mornings.",
    familyBenefit:
      "Directly protects school zones while building resilient neighborhood clean-air habits.",
    winterSmogRelevant: true,
    tailoredForCommutes: ["Car / Cab", "Bus"],
    tailoredForFocus: ["Family with Children", "Neighborhood / Community Hub"],
  },
  {
    id: "act-transit-cycle",
    category: "Transportation",
    title: "Cycle or Walk for Short Errands (< 4 km)",
    description:
      "Pedal or walk for neighbourhood shopping during the midday clean window instead of taking a motorbike or scooter.",
    baseline: "Internal combustion 2-wheeler @ 0.065 kg CO₂e / km",
    alternative: "Active zero-emission mobility (bicycle / walking)",
    emissionFactorKgCO2e: 0.065,
    quantityUnit: "km traveled",
    defaultQuantity: 4,
    estimatedSavingsKgCO2e: 0.26,
    difficulty: "Easy",
    timeRequirement: "15 - 20 minutes",
    assumptions:
      "Zero tailpipe emissions, reduces local street resuspension and idle fuel consumption.",
    directAirImpact:
      "Prevents cold-start two-wheeler hydrocarbon spikes that linger in calm winter lanes.",
    familyBenefit: "Pairs clean midday light activity with zero neighborhood exhaust.",
    winterSmogRelevant: true,
    tailoredForCommutes: ["Two-Wheeler", "Walking / Cycling", "Remote Work"],
  },
  {
    id: "act-transit-carpool",
    category: "Transportation",
    title: "Carpool / Shared Office Commute with Coworkers",
    description:
      "Share your daily office commute with 2 or more colleagues instead of driving individual vehicles.",
    baseline: "Individual personal vehicle journeys",
    alternative: "Shared vehicle with 3 passengers",
    emissionFactorKgCO2e: 0.09,
    quantityUnit: "km traveled",
    defaultQuantity: 20,
    estimatedSavingsKgCO2e: 1.8,
    difficulty: "Medium",
    timeRequirement: "Schedule coordination required",
    assumptions: "Spreads single-vehicle emissions across multiple commuters.",
    directAirImpact:
      "Reduces arterial NOₓ and tyre-wear particulates by taking redundant cars off rush-hour roads.",
    familyBenefit: "Lowers community commute smog load and cuts household fuel costs.",
    winterSmogRelevant: true,
    tailoredForCommutes: ["Car / Cab", "Two-Wheeler"],
    tailoredForFocus: ["Neighborhood / Community Hub", "General Household"],
  },
  {
    id: "act-house-no-burning",
    category: "Household",
    title: "Mulch Dry Leaves & Garden Waste Instead of Burning",
    description:
      "Never burn dry autumn leaves, twilight trash, or cardboard outside—bag for municipal green pickup or mulch beds.",
    baseline: "Open smoldering leaf/waste pile emitting dense winter PM2.5 smoke",
    alternative: "Smokeless soil mulch or green municipal pit collection",
    emissionFactorKgCO2e: 0.45,
    quantityUnit: "kg dry leaves mulched",
    defaultQuantity: 5,
    estimatedSavingsKgCO2e: 2.25,
    difficulty: "Easy",
    timeRequirement: "10 minutes bagging",
    assumptions:
      "Avoids uncontrolled incomplete biomass combustion (~0.45 kg CO₂e-eq black carbon & CH4 avoided per kg).",
    directAirImpact:
      "Stops extreme localized PM2.5 plumes (often pushing lane AQI past 400+) during evening inversions.",
    familyBenefit:
      "Immediately shields nearby elders, infants, and asthmatic neighbors from irritating wood-smoke.",
    winterSmogRelevant: true,
    tailoredForFocus: [
      "Neighborhood / Community Hub",
      "Seniors & Respiratory Care",
      "Family with Children",
    ],
  },
  {
    id: "act-energy-induction",
    category: "Energy",
    title: "Shift Daily Brewing & Reheating to Electric / Induction",
    description:
      "Use an electric kettle, induction plate, or microwave for tea, boiling, and reheating rather than open gas flames.",
    baseline: "Open flame burner adding indoor NO₂ and ultrafine heat aerosols",
    alternative: "Closed-coil electric kettle / induction with zero indoor flame",
    emissionFactorKgCO2e: 0.72,
    quantityUnit: "days switched",
    defaultQuantity: 1,
    estimatedSavingsKgCO2e: 0.72,
    difficulty: "Easy",
    timeRequirement: "Zero extra time (faster boil)",
    assumptions:
      "Combines higher thermal transfer efficiency (~84% vs ~40%) and eliminates unvented gas combustion byproducts.",
    directAirImpact:
      "Eliminates indoor NO₂ spikes when kitchen windows must remain closed against outdoor winter smog.",
    familyBenefit:
      "Keeps shared kitchen & living room air noticeably fresher for children and seniors.",
    winterSmogRelevant: true,
    tailoredForFocus: ["Family with Children", "Seniors & Respiratory Care"],
  },
  {
    id: "act-energy-ac-temp",
    category: "Energy",
    title: "Keep Thermostat Balanced (24°C / Layer Instead of Space Heater)",
    description:
      "Optimize indoor comfort: layer warm cotton indoors in winter or keep AC at 24°C BEE standard instead of heavy thermal load.",
    baseline: "High-draw space heater or 18°C compressor overwork (~1.6 kWh/hr)",
    alternative: "Targeted layering / 24°C balanced comfort (~1.0 kWh/hr)",
    emissionFactorKgCO2e: 0.49, // ~0.6 kWh saved * 0.82 kg CO2e/kWh Indian grid
    quantityUnit: "hours balanced",
    defaultQuantity: 6,
    estimatedSavingsKgCO2e: 2.94,
    difficulty: "Easy",
    timeRequirement: "Instant adjustment",
    assumptions:
      "Each 1°C thermostat moderation saves approx 6% electricity on coal-heavy regional grids.",
    directAirImpact:
      "Cuts peak residential power demand, trimming regional coal plant SO₂ and winter haze formation.",
    familyBenefit:
      "Prevents artificial indoor air over-drying while lowering monthly utility bills.",
    winterSmogRelevant: false,
  },
  {
    id: "act-energy-led",
    category: "Energy",
    title: "Switch Incandescent/CFL Bulbs to High-Efficiency LED",
    description: "Upgrade remaining high-wattage incandescent or aging CFL bulbs to 9W LED lamps.",
    baseline: "60W incandescent bulb running 5 hours (0.30 kWh/day)",
    alternative: "9W LED lamp providing equivalent 800+ lumens (0.045 kWh/day)",
    emissionFactorKgCO2e: 0.21,
    quantityUnit: "bulbs replaced",
    defaultQuantity: 4,
    estimatedSavingsKgCO2e: 0.84,
    difficulty: "Easy",
    timeRequirement: "One-time hardware change",
    assumptions: "BEE 5-star LED rated with 25,000 hours operating life.",
    directAirImpact:
      "Reduces baseline evening power grid draw when winter domestic electricity consumption peaks.",
    familyBenefit: "Instant passive savings across bedrooms and hallways all winter.",
    winterSmogRelevant: false,
  },
  {
    id: "act-house-compost",
    category: "Household",
    title: "Segregate & Compost Organic Kitchen Waste",
    description:
      "Separate wet kitchen peelings and food scraps for home or community aerobic composting instead of dumpfires.",
    baseline: "Anaerobic landfill / open dump decomposition & methane plumes",
    alternative: "Aerobic microbial decomposition yielding nutrient soil humus",
    emissionFactorKgCO2e: 0.52,
    quantityUnit: "kg wet waste composted",
    defaultQuantity: 2,
    estimatedSavingsKgCO2e: 1.04,
    difficulty: "Medium",
    timeRequirement: "5 minutes daily sorting",
    assumptions:
      "Prevents fugitive landfill methane emissions which have 28x the global warming potential of CO2.",
    directAirImpact:
      "Reduces urban landfill spontaneously smoldering fires—a major hidden trigger of city winter haze.",
    familyBenefit:
      "Cuts community waste burning and builds shared rooftop or colony garden compost.",
    winterSmogRelevant: true,
    tailoredForFocus: ["Neighborhood / Community Hub", "General Household"],
  },
  {
    id: "act-house-reusable",
    category: "Household",
    title: "Eliminate Single-Use Plastic Bags with Cloth Totes",
    description:
      "Carry durable cotton/jute shopping bags for market runs instead of single-use plastic burned in urban waste streams.",
    baseline: "Virgin polyethylene carry bags (often burned in unmanaged waste)",
    alternative: "Durable multi-year washable cotton tote",
    emissionFactorKgCO2e: 0.08,
    quantityUnit: "plastic bags avoided",
    defaultQuantity: 5,
    estimatedSavingsKgCO2e: 0.4,
    difficulty: "Easy",
    timeRequirement: "Zero extra time",
    assumptions:
      "Life cycle assessment includes raw petrochemical cracking, manufacturing, and municipal waste handling.",
    directAirImpact:
      "Prevents dioxin and black-carbon emissions caused when uncollected plastic waste burns in winter nights.",
    familyBenefit: "Zero-effort household habit for market and grocery trips.",
    winterSmogRelevant: false,
  },
];

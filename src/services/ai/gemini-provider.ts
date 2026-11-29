import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { DailyPlan, EnvironmentalSnapshot, UserPreferences } from "@/types/environment";
import { getAQIDetail } from "../environment/aqi-standards";
import { getBestWindow } from "../environment/outdoor-window-engine";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "../environment/cpcb-aqi";
import { calculateIndoorGuidance } from "../indoor-air/indoor-engine";
import { NO_HOUSEPLANT_PURIFIER_NOTE } from "../calculators/impact-calculators";
import {
  StructuredChatReply,
  StructuredChatReplySchema,
  StructuredDailyPlanOutput,
  StructuredDailyPlanOutputSchema,
  containsUrgentSymptoms,
  mentionsHouseplantPurifiers,
} from "./plan-schema";

export interface AssistantChatOptions {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  environmentalSnapshot?: EnvironmentalSnapshot;
  userPreferences?: Partial<UserPreferences>;
  aqiStandard?: "CPCB" | "US" | "EU";
}

export interface AssistantChatResult {
  reply: string;
  source: string;
  provider: "gemini" | "fallback";
  modelUsed: string;
  urgentMedicalCare: boolean;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

function normalizeUserPrefs(
  raw: Partial<UserPreferences> | undefined,
  snapshot?: EnvironmentalSnapshot
): UserPreferences {
  return {
    name: raw?.name || "Family",
    city: raw?.city || snapshot?.location.name || "New Delhi",
    latitude: raw?.latitude ?? snapshot?.location.latitude ?? 28.6139,
    longitude: raw?.longitude ?? snapshot?.location.longitude ?? 77.209,
    areaType: raw?.areaType || "residential",
    lifestyle: raw?.lifestyle || "Moderate",
    householdSize: raw?.householdSize ?? 4,
    householdFocus: raw?.householdFocus || "Family with Children",
    healthFlags: raw?.healthFlags || [],
    ventilationLevel: raw?.ventilationLevel || "Moderate Windows",
    cookingFuel: raw?.cookingFuel || "LPG / Induction",
    hasPurifier: raw?.hasPurifier ?? false,
    purifierRoomSizeSqm: raw?.purifierRoomSizeSqm ?? 18,
    masksOwned: raw?.masksOwned || "N95 / FFP2",
    commuteType: raw?.commuteType || "Two-Wheeler",
    commuteDistanceKm: raw?.commuteDistanceKm ?? 12,
    morningWalkHabit: raw?.morningWalkHabit ?? true,
    morningWalkTime: raw?.morningWalkTime || "06:30 AM",
    schoolRunTime: raw?.schoolRunTime || "07:45 AM",
    budgetLevel: raw?.budgetLevel || (raw?.hasPurifier ? "medium" : "low"),
    language: raw?.language || "en",
    familyStatus: raw?.familyStatus || "Everyone home",
    outdoorPreferences: raw?.outdoorPreferences || ["Walking"],
    environmentalPriorities: raw?.environmentalPriorities || ["Family health"],
    preferredAQIStandard: raw?.preferredAQIStandard || "CPCB",
    isDemoUser: raw?.isDemoUser ?? false,
  };
}

export function buildSystemPrompt(
  snapshot: EnvironmentalSnapshot | undefined,
  user: UserPreferences,
  aqiStandard: "CPCB" | "US" | "EU" = snapshot?.aqiStandard || "CPCB"
): string {
  const effectiveAqi = Math.round(snapshot?.aqi ?? 336);
  const cpcbEquiv = toCpcbEquivalentAqi(effectiveAqi, aqiStandard, snapshot?.pollutants?.cpcb_aqi);
  const locationName = snapshot?.location.name || user.city || "New Delhi";
  const aqiDetail = getAQIDetail(effectiveAqi, aqiStandard);
  const stdName = formatStandardName(aqiStandard);
  const outdoor = snapshot
    ? getBestWindow(snapshot)
    : { suggestedWindow: "1:00 PM – 3:00 PM", reasoning: "Midday boundary-layer lift." };
  const ventilation = getVentilationAdvice(cpcbEquiv);

  return [
    `You are AERIS, a warm, evidence-backed GenAI environmental wellness guide helping Indian families and housing societies navigate winter smog and urban air pollution.`,
    `RULE 1 (CODE CALCULATES, YOU EXPLAIN): ONLY cite the exact AQI, PM2.5, percentages, or emission savings provided below. NEVER invent or extrapolate numbers.`,
    `RULE 2 (HEALTH GUARDRAIL): If the user mentions breathlessness, chest pain, bluish lips, or severe wheezing, set urgency="seek_medical_care" and begin with "SEEK MEDICAL CARE NOW" before anything else.`,
    `RULE 3 (SAFETY-CRITICAL VENTILATION): Outdoor CPCB-equivalent AQI is ${cpcbEquiv}. ${ventilation.detailedAdvice} NEVER tell the user to open windows if AQI > 200.`,
    `RULE 4 (NO HOUSEPLANT MYTH): Do NOT recommend potted houseplants to purify smog. If asked, explain honestly: ${NO_HOUSEPLANT_PURIFIER_NOTE}`,
    `RULE 5: Write plainly (~Class-8 reading level). Language requested: ${user.language === "hi" ? "Hindi (simple Devanagari)" : "English"}.`,
    "",
    "COMPUTED TELEMETRY & HOUSEHOLD PROFILE:",
    `- Location: ${locationName} (Area: ${user.areaType || "residential"})`,
    `- Standard: ${stdName} | Index: ${effectiveAqi} (${aqiDetail.label})`,
    `- PM2.5: ${snapshot?.pollutants.pm2_5.value ?? 165} µg/m³ | PM10: ${snapshot?.pollutants.pm10.value ?? 255} µg/m³`,
    `- Weather: ${snapshot?.weather.temperatureC ?? 22}°C, Wind ${snapshot?.weather.windSpeedKmh ?? 4.2} km/h, ${snapshot?.weather.conditionDescription ?? "Dense smog, low wind"}`,
    `- Computed Best Outdoor Window: ${outdoor.suggestedWindow} (${outdoor.reasoning})`,
    `- Household Size: ${user.householdSize} | Today's status: ${user.familyStatus || "Everyone home"} | Health flags: ${(user.healthFlags?.length ? user.healthFlags : ["none"]).join(", ")}`,
    `- Home: Cooking=${user.cookingFuel}, Purifier=${user.hasPurifier ? `Yes (${user.purifierRoomSizeSqm || 18} m²)` : "No"}, Budget=${user.budgetLevel}, Masks=${user.masksOwned}`,
    `- Routine: Commute=${user.commuteType} (${user.commuteDistanceKm || 12} km), Morning walk=${user.morningWalkHabit ? user.morningWalkTime : "No"}`,
    `Return strictly JSON matching the required schema.`,
  ].join("\n");
}

function getUrgentSymptomResponse(user: UserPreferences): AssistantChatResult {
  const reply =
    user.language === "hi"
      ? "SEEK MEDICAL CARE NOW — तुरंत चिकित्सा सहायता लें।\n\nसाँस फूलना, सीने में दर्द, होंठ नीले पड़ना या गंभीर घरघराहट आपातकालीन लक्षण हैं। कृपया तुरंत नजदीकी अस्पताल/आपातकालीन सेवा (102/108) या डॉक्टर से संपर्क करें और अपनी निर्धारित रेस्क्यू इन्हेलर दवा डॉक्टर की सलाह अनुसार पास रखें। घर की हवा या मास्क उपाय बाद की बात हैं — पहले डॉक्टरी जांच जरूरी है।"
      : "SEEK MEDICAL CARE NOW.\n\nSymptoms like breathlessness, chest pain, bluish lips, or severe wheezing require urgent in-person medical evaluation—do not wait to see if indoor air steps help. Call local emergency services (102/108) or go to the nearest clinic/ER immediately, and keep prescribed rescue medication at hand as directed by your doctor.\n\n*(Guidance only — not medical advice.)*";
  return {
    reply,
    source: "Safety Clinical Triage Guardrail",
    provider: "fallback",
    modelUsed: "Safety Clinical Triage Guardrail",
    urgentMedicalCare: true,
  };
}

export async function askGeminiAssistant(
  options: AssistantChatOptions
): Promise<AssistantChatResult> {
  const user = normalizeUserPrefs(options.userPreferences, options.environmentalSnapshot);

  // Clinical red-flag guardrail MUST trigger first before any LLM call
  if (containsUrgentSymptoms(options.message)) {
    return getUrgentSymptomResponse(user);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length < 10) {
    return fallbackAERISResponse(options);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const std = options.aqiStandard || options.environmentalSnapshot?.aqiStandard || "CPCB";
    const systemInstruction = buildSystemPrompt(options.environmentalSnapshot, user, std);

    const model = genAI.getGenerativeModel({
      model: DEFAULT_MODEL,
      systemInstruction,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 700,
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            urgency: { type: SchemaType.STRING, enum: ["normal", "seek_medical_care"] },
            reply: { type: SchemaType.STRING },
            actionBullets: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.STRING },
            },
          },
          required: ["urgency", "reply", "actionBullets"],
        },
      },
    });

    const recentHistory = (options.history || [])
      .slice(-4)
      .map((m) => `${m.role === "user" ? "User" : "AERIS"}: ${m.content}`)
      .join("\n");

    const prompt = `${recentHistory ? `Recent context:\n${recentHistory}\n\n` : ""}User question: ${options.message}`;

    // Attempt 1 + max 1 retry if JSON/Zod validation fails
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await model.generateContent(
          attempt === 0
            ? prompt
            : `${prompt}\n\nIMPORTANT: Output ONLY valid JSON matching {urgency, reply, actionBullets}.`
        );
        const raw = result.response.text();
        const parsed = StructuredChatReplySchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          const data: StructuredChatReply = parsed.data;
          const bulletsText =
            data.actionBullets.length > 0
              ? `\n\n${data.actionBullets.map((b) => `• ${b}`).join("\n")}`
              : "";
          const plantGuard =
            mentionsHouseplantPurifiers(options.message) &&
            !data.reply.toLowerCase().includes("under 2%")
              ? `\n\n${NO_HOUSEPLANT_PURIFIER_NOTE}`
              : "";
          const formatted = `${data.urgency === "seek_medical_care" ? "SEEK MEDICAL CARE NOW.\n\n" : ""}${data.reply}${bulletsText}${plantGuard}`;
          return {
            reply: formatted,
            source: `Google Gemini (${DEFAULT_MODEL})`,
            provider: "gemini",
            modelUsed: DEFAULT_MODEL,
            urgentMedicalCare: data.urgency === "seek_medical_care",
          };
        }
      } catch {
        // Retry once cleanly before falling back
      }
    }

    return fallbackAERISResponse(options);
  } catch (err) {
    console.error("[Gemini Provider Error]:", err);
    return fallbackAERISResponse(options);
  }
}

export async function explainDailyPlanWithGemini(params: {
  snapshot: EnvironmentalSnapshot;
  user: Partial<UserPreferences>;
  deterministicPlan: DailyPlan;
}): Promise<{ plan: DailyPlan; provider: "gemini" | "fallback"; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length < 10) {
    return {
      plan: params.deterministicPlan,
      provider: "fallback",
      modelUsed: "Deterministic Rule Engine",
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const effectiveAqi = Math.round(params.snapshot.aqi);
    const std = params.snapshot.aqiStandard || "CPCB";
    const bandDetail = getAQIDetail(effectiveAqi, std);
    const lang = params.user.language || "en";

    const model = genAI.getGenerativeModel({
      model: DEFAULT_MODEL,
      systemInstruction: `You explain pre-calculated daily smog safety plans warmly in plain ${lang === "hi" ? "Hindi" : "English"} (Class-8 reading level). NEVER invent AQI values, percentages, or emission numbers — reference ONLY the exact values already computed in each item.`,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1200,
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            headline: { type: SchemaType.STRING },
            summary: { type: SchemaType.STRING },
            airAdvisory: { type: SchemaType.STRING },
            actions: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  id: { type: SchemaType.STRING },
                  section: {
                    type: SchemaType.STRING,
                    enum: ["routine", "hacks", "alternatives"],
                  },
                  title: { type: SchemaType.STRING },
                  description: { type: SchemaType.STRING },
                  reason: { type: SchemaType.STRING },
                },
                required: ["id", "section", "title", "description", "reason"],
              },
            },
          },
          required: ["headline", "summary", "airAdvisory", "actions"],
        },
      },
    });

    const payloadSummary = params.deterministicPlan.items.map((item) => ({
      id: item.id,
      section: item.section || "routine",
      suggestedTiming: item.suggestedTiming,
      activity: item.activity,
      explanation: item.explanation,
      exposureImpact: item.exposureImpact,
      emissionImpact: item.emissionImpact,
    }));

    const prompt = JSON.stringify({
      city: params.snapshot.location.name,
      standard: formatStandardName(std),
      aqi: effectiveAqi,
      band: bandDetail.label,
      healthFlags: params.user.healthFlags || [],
      budgetLevel: params.user.budgetLevel || "medium",
      language: lang,
      computedActions: payloadSummary,
    });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        const parsed = StructuredDailyPlanOutputSchema.safeParse(
          JSON.parse(result.response.text())
        );
        if (parsed.success) {
          const llmData: StructuredDailyPlanOutput = parsed.data;
          const byId = new Map(llmData.actions.map((a) => [a.id, a]));
          const mergedItems = params.deterministicPlan.items.map((orig) => {
            const enhanced = byId.get(orig.id);
            if (!enhanced) return orig;
            return {
              ...orig,
              activity: enhanced.title,
              explanation: enhanced.description,
              environmentalContext: enhanced.reason,
            };
          });
          return {
            plan: {
              ...params.deterministicPlan,
              generalSummary: llmData.summary,
              items: mergedItems,
              isAiGenerated: true,
            },
            provider: "gemini",
            modelUsed: DEFAULT_MODEL,
          };
        }
      } catch {
        // Retry once cleanly
      }
    }
  } catch (err) {
    console.error("[Gemini Plan Error]:", err);
  }

  return {
    plan: params.deterministicPlan,
    provider: "fallback",
    modelUsed: "Deterministic Rule Engine",
  };
}

export function fallbackAERISResponse(options: AssistantChatOptions): AssistantChatResult {
  const user = normalizeUserPrefs(options.userPreferences, options.environmentalSnapshot);
  if (containsUrgentSymptoms(options.message)) {
    return getUrgentSymptomResponse(user);
  }

  const snapshot = options.environmentalSnapshot;
  const locationName = snapshot?.location.name || user.city || "New Delhi";
  const effectiveAqi = Math.round(snapshot?.aqi ?? 336);
  const std = options.aqiStandard || snapshot?.aqiStandard || "CPCB";
  const cpcbEquiv = toCpcbEquivalentAqi(effectiveAqi, std, snapshot?.pollutants?.cpcb_aqi);
  const stdName = formatStandardName(std);

  const q = options.message.toLowerCase();
  const aqi = getAQIDetail(effectiveAqi, std);
  const outdoor = snapshot
    ? getBestWindow(snapshot)
    : {
        suggestedWindow: "1:00 PM – 3:00 PM",
        reasoning: "Midday thermal dispersion improves airflow.",
      };
  const ventilation = getVentilationAdvice(cpcbEquiv);
  const indoor = calculateIndoorGuidance(
    {
      roomType: "Bedroom",
      roomAreaSqMeters: user.purifierRoomSizeSqm || 18,
      ceilingHeightMeters: 2.75,
      occupancyCount: user.householdSize || 2,
      ventilationType: "Closed / Minimal",
      hasAirPurifier: Boolean(user.hasPurifier),
      cookingFuel: user.cookingFuel || "LPG / Induction",
      roadProximity:
        user.areaType === "near main road"
          ? "Near busy arterial road"
          : user.areaType === "near industry"
            ? "Residential street"
            : "Away from roads",
      indoorSmokeSources: false,
    },
    cpcbEquiv,
    outdoor.suggestedWindow
  );
  const pm25 = snapshot?.pollutants.pm2_5.value ?? 165;
  const isHi = user.language === "hi";
  const sourceLabel = "AERIS Context Engine (Local Intelligence)";

  if (mentionsHouseplantPurifiers(q)) {
    return {
      reply: `Honest answer for **${locationName}** (${stdName} ${effectiveAqi} • ${aqi.label}, PM2.5 ${pm25} µg/m³): **No, houseplants cannot clean winter smog.**\n\n${NO_HOUSEPLANT_PURIFIER_NOTE}\n\nWhat actually works indoors today:\n• **Ventilation:** ${ventilation.detailedAdvice}\n• **Filtration:** ${indoor.ventilationWarning || "Run a true HEPA purifier or low-cost MERV-13 box-fan filter sized for your bedroom."}\n• **Control indoor smoke:** Wet-mop dust instead of dry sweeping and skip incense/dhoop or mosquito coils.`,
      source: sourceLabel,
      provider: "fallback",
      modelUsed: sourceLabel,
      urgentMedicalCare: false,
    };
  }

  if (
    q.includes("cricket") ||
    q.includes("kid") ||
    q.includes("child") ||
    q.includes("play") ||
    q.includes("run") ||
    q.includes("jog") ||
    q.includes("exercise") ||
    q.includes("walk") ||
    q.includes("outside") ||
    q.includes("outdoor")
  ) {
    const isSensitive =
      (user.healthFlags?.length ?? 0) > 0 ||
      user.householdFocus === "Family with Children" ||
      user.householdFocus === "Seniors & Respiratory Care";

    const advice =
      cpcbEquiv > 200 || (isSensitive && cpcbEquiv > 150)
        ? isHi
          ? `आज बाहर क्रिकेट/दौड़ सुरक्षित नहीं है — **Shift workouts indoors**: **${locationName}** में ${stdName} **${effectiveAqi} (${aqi.label})** और PM2.5 **${pm25} µg/m³** है। तेज़ खेलने से साँस लेने की दर ~4.8 गुना बढ़ जाती है।`
          : `**Shift workouts indoors** today in **${locationName}**: ${stdName} is **${effectiveAqi} (${aqi.label})** with PM2.5 at **${pm25} µg/m³**. Vigorous cricket or running raises breathing volume ~4.8×, pulling heavy particulate load deep into developing or sensitive lungs.`
        : cpcbEquiv > 100
          ? `**Shift workouts indoors** or stick to brief light activity only during **${outdoor.suggestedWindow}** in **${locationName}** (${stdName} **${effectiveAqi}**, **${aqi.label}**). Pull kids or sensitive members inside immediately if coughing starts.`
          : `Conditions in **${locationName}** are **${aqi.label}** (${stdName} **${effectiveAqi}**). Your cleanest outdoor slot for cricket or running is **${outdoor.suggestedWindow}**.`;

    return {
      reply: `${advice}\n\n• **Best window:** ${outdoor.suggestedWindow}\n• **Home rule:** ${ventilation.shortAdvice}\n• **Direct Impact:** Moving outdoor play or exercise into lower-PM2.5 indoor spaces or cleaner midday air cuts inhaled fine-particle dose by up to ~65% when outdoor smog peaks.`,
      source: sourceLabel,
      provider: "fallback",
      modelUsed: sourceLabel,
      urgentMedicalCare: false,
    };
  }

  if (
    q.includes("window") ||
    q.includes("vent") ||
    q.includes("purifier") ||
    q.includes("indoor") ||
    q.includes("hack") ||
    q.includes("free") ||
    q.includes("mask")
  ) {
    return {
      reply: `Indoor air safety plan for **${locationName}** right now (${stdName} **${effectiveAqi} — ${aqi.label}**):\n\n• **Window rule:** ${ventilation.detailedAdvice}\n• **Zero-cost bedroom steps:** Switch to **Wet-Mop Dust Capture** daily (never dry sweep), seal window/door gaps with rolled damp towels, turn on kitchen exhaust while cooking, and eliminate agarbatti/mosquito coils.\n• **Budget filtration:** Target **~${indoor.recommendedCADR} m³/h CADR** for a ${user.purifierRoomSizeSqm || 18} m² room — a low-cost **Corsi-Rosenthal** MERV-13/HEPA box-fan cube delivers ~320–400 m³/h CADR.\n• **Direct Impact:** Blocking outdoor >200 AQI entry and cutting indoor smoke + dry sweeping slashes household PM2.5 exposure sharply.`,
      source: sourceLabel,
      provider: "fallback",
      modelUsed: sourceLabel,
      urgentMedicalCare: false,
    };
  }

  return {
    reply: `Environmental snapshot for **${locationName}** right now: ${stdName} is **${effectiveAqi} (${aqi.label})** and PM2.5 is **${pm25} µg/m³**.\n\n• **Best outdoor window:** **${outdoor.suggestedWindow}** — timing essential errands here avoids morning smog inversion peaks.\n• **Home safety rule:** ${ventilation.shortAdvice}\n• **Direct Impact:** Choosing Metro/bus or carpool over solo driving and preventing leaf/garbage burning reduces both your family's lung dose and neighborhood smog.\n\n*(Guidance only — not medical advice.)*`,
    source: sourceLabel,
    provider: "fallback",
    modelUsed: sourceLabel,
    urgentMedicalCare: false,
  };
}

import { AppLanguage } from "@/types/environment";
import { CPCBBandLabel } from "@/services/environment/cpcb-aqi";

export interface LocaleStrings {
  brandTagline: string;
  cpcbStandardLabel: string;
  sampleDataBadge: string;
  liveDataBadge: string;
  bestOutdoorWindow: string;
  homeAirCare: string;
  updatedPrefix: string;
  minAgo: string;
  justNow: string;
  disclaimerShort: string;
  emergencySymptomNotice: string;
  shareWhatsApp: string;
  howWeCalculated: string;
  ExposureImpactLabel: string;
  EmissionImpactLabel: string;
  routinesSectionTitle: string;
  hacksSectionTitle: string;
  alternativesSectionTitle: string;
  nav: {
    today: string;
    airQuality: string;
    dailyPlan: string;
    planShort: string;
    indoorCare: string;
    cleanHabits: string;
    aiCoach: string;
    coachShort: string;
    impact: string;
    community: string;
    more: string;
    settings: string;
  };
  cpcbBands: Record<CPCBBandLabel, string>;
}

export const TRANSLATIONS: Record<AppLanguage, LocaleStrings> = {
  en: {
    brandTagline: "Navigate winter smog. Protect every breath.",
    cpcbStandardLabel: "Indian AQI (CPCB)",
    sampleDataBadge: "Sample data",
    liveDataBadge: "Live Open-Meteo",
    bestOutdoorWindow: "Best outdoor window",
    homeAirCare: "Home air care",
    updatedPrefix: "Updated",
    minAgo: "min ago",
    justNow: "just now",
    disclaimerShort:
      "Environmental wellness guidance only — not medical advice. Consult a doctor for health symptoms.",
    emergencySymptomNotice:
      "SEEK MEDICAL CARE NOW: Symptoms like breathlessness, chest pain, bluish lips, or severe wheezing require urgent medical attention before any home air steps.",
    shareWhatsApp: "Share on WhatsApp",
    howWeCalculated: "How we calculated this",
    ExposureImpactLabel: "Exposure Impact (Family Health)",
    EmissionImpactLabel: "Emission Impact (Shared Air)",
    routinesSectionTitle: "A. Low-Emission Daily Routine",
    hacksSectionTitle: "B. Budget-Aware Indoor Air Hacks",
    alternativesSectionTitle: "C. Tailored Sustainable Alternatives",
    nav: {
      today: "Today",
      airQuality: "Air Quality",
      dailyPlan: "Daily Plan",
      planShort: "Plan",
      indoorCare: "Indoor Care",
      cleanHabits: "Clean Habits",
      aiCoach: "AI Coach",
      coachShort: "Coach",
      impact: "Impact",
      community: "Society",
      more: "More",
      settings: "Preferences",
    },
    cpcbBands: {
      Good: "Good",
      Satisfactory: "Satisfactory",
      Moderate: "Moderate",
      Poor: "Poor",
      "Very Poor": "Very Poor",
      Severe: "Severe",
    },
  },
  hi: {
    brandTagline: "सर्दियों के स्मॉग से सुरक्षा। हर साँस की देखभाल।",
    cpcbStandardLabel: "भारतीय वायु गुणवत्ता (CPCB)",
    sampleDataBadge: "सैंपल डेटा",
    liveDataBadge: "लाइव Open-Meteo",
    bestOutdoorWindow: "बाहर जाने का सबसे सुरक्षित समय",
    homeAirCare: "घर की हवा की देखभाल",
    updatedPrefix: "अपडेट:",
    minAgo: "मिनट पहले",
    justNow: "अभी",
    disclaimerShort: "केवल पर्यावरण सुरक्षा सलाह — चिकित्सकीय परामर्श नहीं। लक्षण होने पर डॉक्टर से मिलें।",
    emergencySymptomNotice:
      "तुरंत चिकित्सा सहायता लें: साँस फूलना, सीने में दर्द, होंठ नीले पड़ना या गंभीर घरघराहट होने पर तुरंत डॉक्टर या आपातकालीन सेवा से संपर्क करें।",
    shareWhatsApp: "WhatsApp पर शेयर करें",
    howWeCalculated: "हमने यह गणना कैसे की",
    ExposureImpactLabel: "परिवार के स्वास्थ्य पर असर",
    EmissionImpactLabel: "साझा हवा व उत्सर्जन में कमी",
    routinesSectionTitle: "A. कम-उत्सर्जन दैनिक दिनचर्या",
    hacksSectionTitle: "B. कम बजट घरेलू हवा उपाय",
    alternativesSectionTitle: "C. आपके जीवनशैली अनुरूप स्वच्छ विकल्प",
    nav: {
      today: "आज",
      airQuality: "वायु गुणवत्ता",
      dailyPlan: "दैनिक योजना",
      planShort: "योजना",
      indoorCare: "घरेलू सुरक्षा",
      cleanHabits: "स्वच्छ आदतें",
      aiCoach: "AI सलाहकार",
      coachShort: "कोच",
      impact: "प्रभाव",
      community: "सोसाइटी",
      more: "और",
      settings: "सेटिंग्स",
    },
    cpcbBands: {
      Good: "अच्छा (Good)",
      Satisfactory: "संतोषजनक",
      Moderate: "मध्यम",
      Poor: "खराब",
      "Very Poor": "बहुत खराब",
      Severe: "गंभीर",
    },
  },
};

export function getLocaleStrings(lang: AppLanguage = "en"): LocaleStrings {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}

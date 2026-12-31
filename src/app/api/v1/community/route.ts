import { NextRequest, NextResponse } from "next/server";
import { CommunityReport, SocietyGroup } from "@/types/environment";
import { z } from "zod";
import { getErrorMessage } from "@/lib/errors";

export interface CommunityReportItem extends CommunityReport {
  photoDataUrl?: string;
  isSample?: boolean;
}

export interface SocietyLoggedAction {
  id: string;
  societyCode: string;
  title: string;
  co2eKg: number;
  loggedAt: string;
  isSample?: boolean;
}

export interface SocietyResponseGroup extends SocietyGroup {
  isSample?: boolean;
  verifiedKgCO2eSaved: number;
  sampleKgCO2eSaved: number;
}

const DEFAULT_SOCIETIES: Record<string, SocietyGroup & { isSample: boolean }> = {
  "DELHI-VASANT-RWA": {
    code: "DELHI-VASANT-RWA",
    name: "Vasant Kunj Sector-B RWA",
    city: "New Delhi",
    memberCount: 142,
    alertThresholdAqi: 200,
    collectiveKgCO2eSaved: 0,
    recentSharedActions: 0,
    isSample: true,
  },
  "JAIPUR-MALVIYA-RWA": {
    code: "JAIPUR-MALVIYA-RWA",
    name: "Malviya Nagar Block-D Society",
    city: "Jaipur",
    memberCount: 78,
    alertThresholdAqi: 200,
    collectiveKgCO2eSaved: 0,
    recentSharedActions: 0,
    isSample: true,
  },
  "MUMBAI-BANDRA-RWA": {
    code: "MUMBAI-BANDRA-RWA",
    name: "Bandra West Pali Residents",
    city: "Mumbai",
    memberCount: 96,
    alertThresholdAqi: 150,
    collectiveKgCO2eSaved: 0,
    recentSharedActions: 0,
    isSample: true,
  },
  "BLR-INDIRA-RWA": {
    code: "BLR-INDIRA-RWA",
    name: "Indiranagar 100ft Civic Circle",
    city: "Bengaluru",
    memberCount: 115,
    alertThresholdAqi: 150,
    collectiveKgCO2eSaved: 0,
    recentSharedActions: 0,
    isSample: true,
  },
};

const societiesStore: Map<string, SocietyGroup & { isSample?: boolean }> = new Map(
  Object.entries(DEFAULT_SOCIETIES)
);

const societyActionsStore: SocietyLoggedAction[] = [
  {
    id: "act-seed-1",
    societyCode: "DELHI-VASANT-RWA",
    title: "Shifted Gate-3 commute to Delhi Metro (3 households)",
    co2eKg: 14.4,
    loggedAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    isSample: true,
  },
  {
    id: "act-seed-2",
    societyCode: "DELHI-VASANT-RWA",
    title: "Composted 12 kg swept park leaves instead of burning",
    co2eKg: 17.4,
    loggedAt: new Date(Date.now() - 8 * 3600000).toISOString(),
    isSample: true,
  },
  {
    id: "act-seed-3",
    societyCode: "JAIPUR-MALVIYA-RWA",
    title: "Morning school carpool (4 families combined)",
    co2eKg: 7.68,
    loggedAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    isSample: true,
  },
];

const reportsStore: CommunityReportItem[] = [
  {
    id: "rep-seed-1",
    societyCode: "DELHI-VASANT-RWA",
    reporterName: "R. Kapoor (Block B)",
    category: "Leaf Burning",
    areaLabel: "Gate 3 Park Perimeter",
    description: "Dry park leaves piled near storm drain starting to smoulder.",
    latOffset: 32,
    lonOffset: 68,
    reportedAt: new Date(Date.now() - 48 * 60000).toISOString(),
    flaggedAbuseCount: 0,
    status: "Active",
    isSample: true,
  },
  {
    id: "rep-seed-2",
    societyCode: "JAIPUR-MALVIYA-RWA",
    reporterName: "S. Rathore (Block D)",
    category: "Garbage Burning",
    areaLabel: "Service Lane Park Corner",
    description: "Swept garden debris smouldering along perimeter wall.",
    latOffset: 64,
    lonOffset: 42,
    reportedAt: new Date(Date.now() - 95 * 60000).toISOString(),
    flaggedAbuseCount: 0,
    status: "Active",
    isSample: true,
  },
];

// Rate-limiter window (25s between burn reports per clientId)
const RATE_LIMIT_WINDOW_MS = 25_000;
const lastReportTimestamps = new Map<string, number>();

function recordReportTimestamp(rateKey: string, now: number): void {
  if (lastReportTimestamps.size >= 200) {
    for (const [k, ts] of lastReportTimestamps.entries()) {
      if (now - ts >= RATE_LIMIT_WINDOW_MS) {
        lastReportTimestamps.delete(k);
      }
    }
  }
  lastReportTimestamps.set(rateKey, now);
}

function computeSocietyMetrics(code: string) {
  const matched = societyActionsStore.filter((a) => a.societyCode === code);
  const sampleSum = matched.filter((a) => a.isSample).reduce((acc, item) => acc + item.co2eKg, 0);
  const verifiedSum = matched
    .filter((a) => !a.isSample)
    .reduce((acc, item) => acc + item.co2eKg, 0);
  return {
    totalKg: Math.round((sampleSum + verifiedSum) * 100) / 100,
    sampleKg: Math.round(sampleSum * 100) / 100,
    verifiedKg: Math.round(verifiedSum * 100) / 100,
    count: matched.length,
  };
}

function hydrateSociety(base: SocietyGroup & { isSample?: boolean }): SocietyResponseGroup {
  const { totalKg, sampleKg, verifiedKg, count } = computeSocietyMetrics(base.code);
  return {
    ...base,
    collectiveKgCO2eSaved: totalKg,
    recentSharedActions: count,
    sampleKgCO2eSaved: sampleKg,
    verifiedKgCO2eSaved: verifiedKg,
    isSample: Boolean(base.isSample || sampleKg > 0),
  };
}

function findMatchingCityCode(cityName: string): string | null {
  const lower = cityName.toLowerCase();
  for (const s of societiesStore.values()) {
    if (lower.includes(s.city.toLowerCase()) || s.city.toLowerCase().includes(lower)) {
      return s.code;
    }
  }
  return null;
}

const JoinSocietySchema = z.object({
  action: z.literal("join_society"),
  code: z.string().trim().min(3).max(32),
  city: z.string().trim().min(2).max(60).optional(),
  customName: z.string().trim().min(3).max(80).optional(),
  alertThresholdAqi: z.number().min(50).max(400).optional(),
});

const LogChoiceSchema = z.object({
  action: z.literal("log_choice"),
  societyCode: z.string().trim().min(3).max(32),
  co2eKg: z.number().positive().max(200),
  title: z.string().trim().min(2).max(120).optional(),
});

const ReportBurnSchema = z.object({
  action: z.literal("report_burn"),
  societyCode: z.string().trim().min(3).max(32),
  reporterName: z.string().trim().max(64).optional(),
  category: z.enum([
    "Garbage Burning",
    "Leaf Burning",
    "Construction Dust",
    "Diesel / Generator Plume",
    "Other",
  ]),
  areaLabel: z.string().trim().min(3).max(100),
  description: z.string().trim().min(5).max(300),
  photoDataUrl: z.string().max(350_000).optional(),
  clientId: z.string().max(64).optional(),
  latOffset: z.number().min(8).max(92).optional(),
  lonOffset: z.number().min(8).max(92).optional(),
});

const FlagAbuseSchema = z.object({
  action: z.literal("flag_abuse"),
  reportId: z.string().min(1),
});

const CommunityPostSchema = z.discriminatedUnion("action", [
  JoinSocietySchema,
  LogChoiceSchema,
  ReportBurnSchema,
  FlagAbuseSchema,
]);

export async function GET(req: NextRequest) {
  const rawCode = req.nextUrl.searchParams.get("code")?.trim();
  const city = req.nextUrl.searchParams.get("city")?.trim() || "New Delhi";
  const citySuggestedCode = findMatchingCityCode(city);

  if (!rawCode) {
    return NextResponse.json({
      society: null,
      citySuggestedCode,
      loggedActions: [],
      reports: [],
      presetCodes: Array.from(societiesStore.keys()),
    });
  }

  const code = rawCode.toUpperCase();
  const society = societiesStore.get(code) ?? {
    code,
    name: `${code} Neighbourhood Circle`,
    city,
    memberCount: 1,
    alertThresholdAqi: 200,
    collectiveKgCO2eSaved: 0,
    recentSharedActions: 0,
    isSample: false,
  };

  const visibleReports = reportsStore.filter(
    (r) => r.societyCode === code && r.status !== "Under Review"
  );

  return NextResponse.json({
    society: hydrateSociety(society),
    citySuggestedCode,
    loggedActions: societyActionsStore.filter((a) => a.societyCode === code),
    reports: visibleReports,
    presetCodes: Array.from(societiesStore.keys()),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CommunityPostSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid community payload", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === "join_society") {
      const normalizedCode = data.code.toUpperCase();
      let existing = societiesStore.get(normalizedCode);
      if (!existing) {
        existing = {
          code: normalizedCode,
          name: data.customName || `${normalizedCode} Housing Society`,
          city: data.city || "New Delhi",
          memberCount: 1,
          alertThresholdAqi: data.alertThresholdAqi ?? 200,
          collectiveKgCO2eSaved: 0,
          recentSharedActions: 0,
          isSample: false,
        };
        societiesStore.set(normalizedCode, existing);
      } else if (data.alertThresholdAqi !== undefined) {
        existing = { ...existing, alertThresholdAqi: data.alertThresholdAqi };
        societiesStore.set(normalizedCode, existing);
      }
      return NextResponse.json({
        society: hydrateSociety(existing),
        loggedActions: societyActionsStore.filter((a) => a.societyCode === normalizedCode),
        reports: reportsStore.filter(
          (r) => r.societyCode === normalizedCode && r.status !== "Under Review"
        ),
      });
    }

    if (data.action === "log_choice") {
      const normalizedCode = data.societyCode.toUpperCase();
      let existing = societiesStore.get(normalizedCode);
      if (!existing) {
        existing = {
          code: normalizedCode,
          name: `${normalizedCode} Housing Society`,
          city: "India",
          memberCount: 1,
          alertThresholdAqi: 200,
          collectiveKgCO2eSaved: 0,
          recentSharedActions: 0,
          isSample: false,
        };
      }
      societyActionsStore.unshift({
        id: `act-${Date.now()}`,
        societyCode: normalizedCode,
        title: data.title || "Member logged low-emission daily choice",
        co2eKg: data.co2eKg,
        loggedAt: new Date().toISOString(),
        isSample: false,
      });
      const updated = hydrateSociety(existing);
      societiesStore.set(normalizedCode, updated);
      return NextResponse.json({
        society: updated,
        loggedActions: societyActionsStore.filter((a) => a.societyCode === normalizedCode),
      });
    }

    if (data.action === "report_burn") {
      const rateKey = data.clientId || "anonymous-web";
      const lastTs = lastReportTimestamps.get(rateKey) ?? 0;
      const now = Date.now();
      if (now - lastTs < RATE_LIMIT_WINDOW_MS) {
        return NextResponse.json(
          { error: "Please wait 25 seconds before filing another burning report." },
          { status: 429 }
        );
      }
      recordReportTimestamp(rateKey, now);

      const normalizedCode = data.societyCode.toUpperCase();
      const report: CommunityReportItem = {
        id: `rep-${now}`,
        societyCode: normalizedCode,
        reporterName: data.reporterName || "Resident",
        category: data.category,
        areaLabel: data.areaLabel,
        description: data.description,
        photoDataUrl:
          data.photoDataUrl && data.photoDataUrl.startsWith("data:image/")
            ? data.photoDataUrl
            : undefined,
        reportedAt: new Date(now).toISOString(),
        latOffset: data.latOffset ?? Math.floor(20 + Math.random() * 60),
        lonOffset: data.lonOffset ?? Math.floor(20 + Math.random() * 60),
        flaggedAbuseCount: 0,
        status: "Active",
        isSample: false,
      };
      reportsStore.unshift(report);
      return NextResponse.json({ report });
    }

    if (data.action === "flag_abuse") {
      const idx = reportsStore.findIndex((r) => r.id === data.reportId);
      if (idx === -1) {
        return NextResponse.json({ error: "Report not found" }, { status: 404 });
      }
      const current = reportsStore[idx];
      const nextFlags = current.flaggedAbuseCount + 1;
      const hidden = nextFlags >= 2;
      reportsStore[idx] = {
        ...current,
        flaggedAbuseCount: nextFlags,
        status: hidden ? "Under Review" : current.status,
      };
      return NextResponse.json({
        report: reportsStore[idx],
        hidden,
      });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "Failed to process community request", message: getErrorMessage(err) },
      { status: 500 }
    );
  }
}

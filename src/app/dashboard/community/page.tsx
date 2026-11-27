"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Flag,
  MapPin,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { CommunityReport, SocietyGroup } from "@/types/environment";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

interface CommunityReportItem extends CommunityReport {
  photoDataUrl?: string;
  isSample?: boolean;
}

interface SocietyLoggedAction {
  id: string;
  societyCode: string;
  title: string;
  co2eKg: number;
  loggedAt: string;
  isSample?: boolean;
}

interface SocietyGroupExtended extends SocietyGroup {
  isSample?: boolean;
  verifiedKgCO2eSaved?: number;
  sampleKgCO2eSaved?: number;
}

export default function CommunityPage() {
  const { user, updateUserPreferences, snapshot, location, aqiStandard, language, showToast } =
    useAerisStore();
  const t = getLocaleStrings(language);

  const [codeInput, setCodeInput] = useState(user.societyCode || "");
  const [activeCode, setActiveCode] = useState(user.societyCode || "");
  const [society, setSociety] = useState<SocietyGroupExtended | null>(null);
  const [citySuggestedCode, setCitySuggestedCode] = useState<string | null>(null);
  const [loggedActions, setLoggedActions] = useState<SocietyLoggedAction[]>([]);
  const [reports, setReports] = useState<CommunityReportItem[]>([]);
  const [presetCodes, setPresetCodes] = useState<string[]>([
    "DELHI-VASANT-RWA",
    "JAIPUR-MALVIYA-RWA",
    "MUMBAI-BANDRA-RWA",
    "BLR-INDIRA-RWA",
  ]);
  const [isLoading, setIsLoading] = useState(true);

  // Burn reporter state
  const [burnCategory, setBurnCategory] = useState<CommunityReport["category"]>("Leaf Burning");
  const [burnLocation, setBurnLocation] = useState("");
  const [burnDesc, setBurnDesc] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [pinCoords, setPinCoords] = useState<{ x: number; y: number }>({ x: 48, y: 52 });
  const [isSubmittingBurn, setIsSubmittingBurn] = useState(false);

  useEffect(() => {
    if (user.societyCode) {
      setActiveCode(user.societyCode);
      setCodeInput(user.societyCode);
    }
  }, [user.societyCode]);

  const loadSociety = useCallback(async (targetCode: string, currentCity: string) => {
    setIsLoading(true);
    try {
      const qs = new URLSearchParams({ city: currentCity });
      if (targetCode) qs.set("code", targetCode);
      const res = await fetch(`/api/v1/community?${qs.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setSociety(data.society ?? null);
      setCitySuggestedCode(data.citySuggestedCode ?? null);
      setLoggedActions(data.loggedActions || []);
      setReports(data.reports || []);
      if (Array.isArray(data.presetCodes)) {
        setPresetCodes(data.presetCodes);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSociety(activeCode, location.name);
  }, [activeCode, location.name, loadSociety]);

  const joinCodeDirect = async (rawCode: string) => {
    const cleaned = rawCode.trim().toUpperCase();
    if (cleaned.length < 3) return;
    const res = await fetch("/api/v1/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "join_society",
        code: cleaned,
        city: location.name,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setActiveCode(cleaned);
      setCodeInput(cleaned);
      updateUserPreferences({ societyCode: cleaned });
      setSociety(data.society);
      setLoggedActions(data.loggedActions || []);
      setReports(data.reports || []);
      showToast(`Joined ${data.society.name} (${cleaned})`, { tone: "success" });
    }
  };

  const handleJoinSociety = async (e: React.FormEvent) => {
    e.preventDefault();
    await joinCodeDirect(codeInput);
  };

  const handleLeaveSociety = () => {
    setActiveCode("");
    setCodeInput("");
    setSociety(null);
    setLoggedActions([]);
    setReports([]);
    updateUserPreferences({ societyCode: "" });
  };

  const handleQuickLogChoice = async (label: string, co2eKg: number) => {
    if (!activeCode) return;
    const res = await fetch("/api/v1/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "log_choice",
        societyCode: activeCode,
        co2eKg,
        title: label,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSociety(data.society);
      setLoggedActions(data.loggedActions || []);
      showToast(`Logged to society pool: ${label} (+${co2eKg} kg CO₂e)`, { tone: "success" });
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300_000) {
      showToast("Please pick an image under 300 KB.", { tone: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitBurnReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCode) return;
    if (burnLocation.trim().length < 3 || burnDesc.trim().length < 5) {
      showToast("Add spot location & short note first.", { tone: "error" });
      return;
    }
    setIsSubmittingBurn(true);
    try {
      const res = await fetch("/api/v1/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "report_burn",
          societyCode: activeCode,
          reporterName: user.name || "Resident",
          category: burnCategory,
          areaLabel: burnLocation.trim(),
          description: burnDesc.trim(),
          photoDataUrl,
          clientId: user.name || "resident-session",
          latOffset: pinCoords.y,
          lonOffset: pinCoords.x,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not submit report right now.", { tone: "error" });
        return;
      }
      setReports((prev) => [data.report, ...prev]);
      setBurnLocation("");
      setBurnDesc("");
      setPhotoDataUrl(undefined);
      showToast("Smoke hotspot pinned on society map.", { tone: "success" });
    } finally {
      setIsSubmittingBurn(false);
    }
  };

  const handleFlagAbuse = async (reportId: string) => {
    const res = await fetch("/api/v1/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "flag_abuse", reportId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.hidden) {
        setReports((prev) => prev.filter((r) => r.id !== reportId));
        showToast("Report flagged and hidden pending RWA review.", { tone: "info" });
      } else {
        setReports((prev) => prev.map((r) => (r.id === reportId ? data.report : r)));
        showToast("Moderation flag recorded (1 more hides spam).", { tone: "info" });
      }
    }
  };

  const currentAqi = Math.round(snapshot?.aqi ?? 336);
  const stdName = formatStandardName(aqiStandard);
  const aqiDetail = getAQIDetail(currentAqi, aqiStandard);
  const cpcbEquiv = toCpcbEquivalentAqi(currentAqi, aqiStandard, snapshot?.pollutants?.cpcb_aqi);
  const ventilation = getVentilationAdvice(cpcbEquiv);
  const outdoor = snapshot ? getBestWindow(snapshot) : { suggestedWindow: "1:00 PM – 3:00 PM" };
  const thresholdExceeded = society
    ? cpcbEquiv >= society.alertThresholdAqi
    : cpcbEquiv > 200;

  const whatsappText = encodeURIComponent(
    `*AERIS Daily Air Brief — ${location.name}* (${society?.name || activeCode || location.name})\n` +
      `• ${stdName}: *${currentAqi} (${aqiDetail.label})*\n` +
      `• Cleanest Outdoor Window: *${outdoor.suggestedWindow}*\n` +
      `• Home Advisory: ${ventilation.shortAdvice}` +
      (activeCode ? `\n• Society code: ${activeCode}` : "")
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;

  return (
    <div className="space-y-6">
      {/* Header + WhatsApp Broadcast */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">
            Neighbourhood &amp; RWA Network • {location.name}
          </span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Your Society{" "}
            <span className="font-serif italic font-normal text-accent">Clean Air Hub</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary max-w-2xl">
            Coordinate shared smog alerts, flag local leaf or garbage burning, and pool verified
            low-emission choices across your RWA or lane in {location.name}.
          </p>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="lg-btn lg-btn-prominent inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full text-xs font-semibold shrink-0"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.shareWhatsApp}</span>
        </a>
      </div>

      {/* Empty Join or Create State when no society is active yet */}
      {!activeCode || !society ? (
        <section
          aria-label="Join or create your society"
          className="atmosphere-card rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>No society joined yet for {location.name}</span>
              </div>
              <h2 className="text-xl font-semibold text-foreground">Join or create your society</h2>
              <p className="text-xs sm:text-sm text-foreground-secondary max-w-xl">
                Enter your housing society or ward code to start an empty ledger at 0.0 kg CO₂e, or
                preview a city sample directory below.
              </p>
            </div>
          </div>

          <form onSubmit={handleJoinSociety} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
            <label htmlFor="empty-society-code" className="sr-only">
              Society or RWA code
            </label>
            <input
              id="empty-society-code"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={`e.g. ${location.name.toUpperCase().replace(/\s+/g, "-")}-BLOCK-A`}
              className="flex-1 min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
            <button
              type="submit"
              {...liquidPointerProps}
              className="lg-btn lg-btn-prominent px-5 min-h-[44px] rounded-full text-xs font-semibold whitespace-nowrap"
            >
              Join or Create Society
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center gap-2 text-xs text-foreground-secondary">
              <span>Or preview a sample directory:</span>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-[10px] font-medium text-foreground-secondary">
                Sample data
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {citySuggestedCode && (
                <button
                  type="button"
                  onClick={() => joinCodeDirect(citySuggestedCode)}
                  className="px-3.5 min-h-[40px] rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/35"
                >
                  Preview {location.name}: {citySuggestedCode} (Sample data)
                </button>
              )}
              {presetCodes
                .filter((c) => c !== citySuggestedCode)
                .map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => joinCodeDirect(c)}
                    className="px-3 min-h-[40px] rounded-full text-xs font-medium bg-white/[0.03] text-foreground-secondary border border-white/[0.08] hover:text-foreground"
                  >
                    {c} (Sample data)
                  </button>
                ))}
            </div>
          </div>

          <div className="atmosphere-well rounded-2xl p-4 text-xs text-foreground-secondary">
            <strong className="text-foreground">Daily Brief ({location.name}):</strong> {stdName}{" "}
            {currentAqi} ({aqiDetail.label}) • Best outdoor window:{" "}
            <strong className="text-foreground">{outdoor.suggestedWindow}</strong>.{" "}
            {ventilation.shortAdvice}
          </div>
        </section>
      ) : (
        <>
          {/* Society Code Switcher + Alert Threshold Banner */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 atmosphere-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Users className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-foreground">
                    {isLoading ? "Loading society..." : society.name}
                  </h2>
                  {society.isSample && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-300/15 text-amber-200 border border-amber-300/30">
                      Sample data
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent/15 text-accent border border-accent/30 tabular-nums">
                    {activeCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleLeaveSociety}
                    className="text-[11px] text-foreground-secondary hover:text-foreground underline"
                  >
                    Switch / Leave
                  </button>
                </div>
              </div>

              <form onSubmit={handleJoinSociety} className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="society-code-input" className="sr-only">
                  Enter society or RWA code
                </label>
                <input
                  id="society-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Enter new society code..."
                  className="flex-1 min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
                <button
                  type="submit"
                  {...liquidPointerProps}
                  className="lg-btn lg-btn-glass px-4 min-h-[44px] rounded-2xl text-xs font-semibold text-accent whitespace-nowrap"
                >
                  Join / Create Code
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {presetCodes.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => joinCodeDirect(c)}
                    className={`px-3 min-h-[36px] rounded-full text-[11px] font-medium border transition-colors ${
                      activeCode === c
                        ? "bg-accent/15 text-accent border-accent/35 font-semibold"
                        : "bg-white/[0.03] text-foreground-secondary border-white/[0.08] hover:text-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {/* Threshold Alert Banner */}
              <div
                className={`rounded-2xl p-4 border flex items-start gap-3 ${
                  thresholdExceeded
                    ? "bg-aeris-danger/10 border-aeris-danger/35"
                    : "bg-accent/10 border-accent/25"
                }`}
              >
                {thresholdExceeded ? (
                  <ShieldAlert
                    className="w-5 h-5 text-aeris-danger shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="w-5 h-5 text-accent shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-foreground">
                    {thresholdExceeded
                      ? `Shared Society Alert: ${location.name} crossed CPCB ${society.alertThresholdAqi} (${stdName} ${currentAqi} • ${aqiDetail.label})`
                      : `Below society alert threshold (${stdName} ${currentAqi} • ${aqiDetail.label})`}
                  </p>
                  <p className="text-foreground-secondary leading-relaxed">
                    Daily Brief: Best outdoor window is{" "}
                    <strong className="text-foreground">{outdoor.suggestedWindow}</strong>.{" "}
                    {ventilation.shortAdvice}
                  </p>
                </div>
              </div>
            </div>

            {/* Collective Verified Society Counter */}
            <div className="lg:col-span-5 atmosphere-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-accent">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Logged Society Impact ({society.recentSharedActions} actions)</span>
                  </span>
                  {(society.sampleKgCO2eSaved ?? 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-300/15 border border-amber-300/30 text-amber-200 text-[10px] font-semibold">
                      Includes Sample data
                    </span>
                  )}
                </div>
                <div className="text-3xl sm:text-4xl font-semibold text-foreground tabular-nums">
                  {society.collectiveKgCO2eSaved.toFixed(1)}{" "}
                  <span className="text-base font-normal text-foreground-secondary">
                    kg CO₂e avoided
                  </span>
                </div>
                <p className="text-xs text-foreground-secondary leading-relaxed">
                  Computed by summing logged actions in{" "}
                  <span className="text-foreground font-medium">{activeCode}</span>. Pre-seeded
                  showcase logs are tagged &ldquo;Sample data&rdquo;.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-medium text-foreground-muted block">
                  Log your household action to society pool:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogChoice("Metro/bus over solo drive", 1.74)}
                    className="min-h-[44px] rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-accent/10 px-3 py-2 text-left text-xs text-foreground transition-colors"
                  >
                    +1.74 kg · Metro commute
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogChoice("Composted 2 kg dry leaves", 2.9)}
                    className="min-h-[44px] rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-accent/10 px-3 py-2 text-left text-xs text-foreground transition-colors"
                  >
                    +2.90 kg · Zero leaf fire
                  </button>
                </div>

                {loggedActions.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] space-y-1.5 max-h-28 overflow-y-auto">
                    {loggedActions.slice(0, 4).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between text-[11px] text-foreground-secondary gap-2"
                      >
                        <span className="truncate flex items-center gap-1.5">
                          <span className="truncate">{act.title}</span>
                          {act.isSample && (
                            <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-[9px] text-amber-200 shrink-0">
                              Sample data
                            </span>
                          )}
                        </span>
                        <span className="text-accent font-semibold tabular-nums shrink-0">
                          +{act.co2eKg} kg
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <Link
                  href="/dashboard/sustainable-living"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline pt-1"
                >
                  <span>Log full household calculators &rarr;</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Burning Incident Map + Report Form + Moderation */}
          <section
            aria-label="Open burning incident tracker"
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Interactive Map + Active Incidents */}
            <div className="lg:col-span-7 atmosphere-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Neighbourhood Smoke &amp; Burning Map
                  </h2>
                  <p className="text-xs text-foreground-secondary">
                    Tap inside the society grid to position a pin, or inspect flagged incidents
                    below.
                  </p>
                </div>
                <span className="text-xs text-foreground-muted tabular-nums">
                  {reports.length} active report{reports.length === 1 ? "" : "s"}
                </span>
              </div>

              <div
                role="application"
                aria-label="Society sector block map — click or tap to move new report pin"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(
                    8,
                    Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100))
                  );
                  const y = Math.max(
                    8,
                    Math.min(92, Math.round(((e.clientY - rect.top) / rect.height) * 100))
                  );
                  setPinCoords({ x, y });
                }}
                className="relative h-56 sm:h-64 w-full rounded-2xl border border-white/[0.1] bg-[#0B1114] overflow-hidden cursor-crosshair select-none"
              >
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="w-full h-full opacity-45"
                >
                  <defs>
                    <pattern id="rwaGrid" width="12.5" height="12.5" patternUnits="userSpaceOnUse">
                      <path
                        d="M 12.5 0 L 0 0 0 12.5"
                        fill="none"
                        stroke="rgba(132,228,181,0.18)"
                        strokeWidth="0.4"
                      />
                    </pattern>
                  </defs>
                  <rect width="100" height="100" fill="url(#rwaGrid)" />
                  <path d="M 10 50 L 90 50" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
                  <path d="M 50 8 L 50 92" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
                  <rect
                    x="18"
                    y="18"
                    width="24"
                    height="24"
                    rx="3"
                    fill="rgba(132,228,181,0.08)"
                    stroke="rgba(132,228,181,0.25)"
                    strokeWidth="0.5"
                  />
                  <rect
                    x="58"
                    y="58"
                    width="26"
                    height="24"
                    rx="3"
                    fill="rgba(255,255,255,0.04)"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="0.5"
                  />
                </svg>

                <div
                  style={{ left: `${pinCoords.x}%`, top: `${pinCoords.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-background shadow-lg ring-4 ring-accent/25 text-[10px] font-bold">
                    +
                  </span>
                </div>

                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    style={{ left: `${rep.lonOffset}%`, top: `${rep.latOffset}%` }}
                    title={`${rep.category}: ${rep.areaLabel}`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-aeris-danger text-white shadow-lg ring-4 ring-aeris-danger/30">
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                ))}

                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-foreground-secondary bg-background/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/[0.08] pointer-events-none">
                  <span>{society.name} Sector Map</span>
                  <span className="tabular-nums">
                    New pin: {pinCoords.x}%, {pinCoords.y}%
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {reports.length === 0 ? (
                  <p className="text-xs text-foreground-secondary py-2">
                    No active smoke or burning reports for {activeCode}.
                  </p>
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {rep.photoDataUrl ? (
                          <img
                            src={rep.photoDataUrl}
                            alt={`Reported ${rep.category} at ${rep.areaLabel}`}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-aeris-danger/15 border border-aeris-danger/30 flex items-center justify-center text-aeris-danger shrink-0">
                            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-foreground">
                              {rep.areaLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-amber-300/15 text-amber-200 border border-amber-300/25">
                              {rep.category}
                            </span>
                            {rep.isSample && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.06] text-foreground-secondary border border-white/[0.1]">
                                Sample data
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-foreground-secondary leading-snug">
                            {rep.description}
                          </p>
                          <span className="text-[11px] text-foreground-muted flex items-center gap-1">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {rep.reporterName} •{" "}
                            {new Date(rep.reportedAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleFlagAbuse(rep.id)}
                        aria-label={`Report abuse for ${rep.areaLabel}`}
                        className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-xl text-[11px] text-foreground-secondary hover:text-aeris-danger border border-white/[0.08] hover:border-aeris-danger/35 shrink-0"
                      >
                        <Flag className="w-3 h-3" aria-hidden="true" />
                        <span>Report abuse</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Report Burning Form */}
            <form
              onSubmit={handleSubmitBurnReport}
              className="lg:col-span-5 atmosphere-card rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                  Report Garbage / Leaf Burning
                </h2>
                <p className="text-xs text-foreground-secondary">
                  Protected by cooldown moderation &amp; community abuse reporting.
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground-secondary block">
                  Smoke Type
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["Leaf Burning", "Garbage Burning", "Other"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBurnCategory(cat)}
                      className={`min-h-[44px] px-2 rounded-xl text-xs font-medium border ${
                        burnCategory === cat
                          ? "bg-accent/15 text-accent border-accent/40 font-semibold"
                          : "bg-white/[0.03] text-foreground-secondary border-white/[0.08]"
                      }`}
                    >
                      {cat.replace(" Burning", "")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="burn-loc"
                  className="text-xs font-medium text-foreground-secondary block"
                >
                  Exact Lane / Gate / Park Spot
                </label>
                <input
                  id="burn-loc"
                  type="text"
                  value={burnLocation}
                  onChange={(e) => setBurnLocation(e.target.value)}
                  placeholder="e.g. Behind Gate 2 Guardroom"
                  className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="burn-desc"
                  className="text-xs font-medium text-foreground-secondary block"
                >
                  Brief Note for RWA Security / MCD
                </label>
                <textarea
                  id="burn-desc"
                  rows={3}
                  value={burnDesc}
                  onChange={(e) => setBurnDesc(e.target.value)}
                  placeholder="e.g. Sweeper lit dry leaf heap; dense smoke drifting into B-block bedrooms."
                  className="w-full rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="burn-photo"
                  className="inline-flex items-center gap-2 px-3.5 min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] text-xs font-medium text-foreground-secondary hover:text-foreground cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>
                    {photoDataUrl ? "Photo attached ✓ (change)" : "Attach optional photo (<300 KB)"}
                  </span>
                  <input
                    id="burn-photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmittingBurn}
                {...liquidPointerProps}
                className="w-full lg-btn lg-btn-prominent min-h-[46px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmittingBurn ? "Submitting..." : "Submit Society Report"}</span>
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { CommunityReport } from "@/types/environment";
import { getLocaleStrings } from "@/lib/i18n/strings";
import {
  CommunityReportItem,
  DEFAULT_PRESET_CODES,
  MAX_BURN_PHOTO_BYTES,
  SocietyGroupExtended,
  SocietyLoggedAction,
} from "@/config/community";
import { SocietyEmptyPanel, SocietyPanel } from "@/components/community/SocietyPanel";
import { ImpactCounter } from "@/components/community/ImpactCounter";
import { BurningMap } from "@/components/community/BurningMap";
import { ReportForm } from "@/components/community/ReportForm";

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
  const [presetCodes, setPresetCodes] = useState<string[]>(DEFAULT_PRESET_CODES);
  const [isLoading, setIsLoading] = useState(true);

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
    if (file.size > MAX_BURN_PHOTO_BYTES) {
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
  const thresholdExceeded = society ? cpcbEquiv >= society.alertThresholdAqi : cpcbEquiv > 200;

  const whatsappText = encodeURIComponent(
    `*AERIS Daily Air Brief — ${location.name}* (${society?.name || activeCode || location.name})\n` +
      `• ${stdName}: *${currentAqi} (${aqiDetail.label})*\n` +
      `• Cleanest Outdoor Window: *${outdoor.suggestedWindow}*\n` +
      `• Home Advisory: ${ventilation.shortAdvice}` +
      (activeCode ? `\n• Society code: ${activeCode}` : "")
  );

  return (
    <div className="space-y-6">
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
          href={`https://wa.me/?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="lg-btn lg-btn-prominent inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full text-xs font-semibold shrink-0"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.shareWhatsApp}</span>
        </a>
      </div>

      {!activeCode || !society ? (
        <SocietyEmptyPanel
          locationName={location.name}
          codeInput={codeInput}
          citySuggestedCode={citySuggestedCode}
          presetCodes={presetCodes}
          stdName={stdName}
          currentAqi={currentAqi}
          aqiDetail={aqiDetail}
          outdoorWindow={outdoor.suggestedWindow}
          ventilation={ventilation}
          onCodeInputChange={setCodeInput}
          onJoinSubmit={handleJoinSociety}
          onJoinPreset={joinCodeDirect}
        />
      ) : (
        <>
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <SocietyPanel
              society={society}
              isLoading={isLoading}
              activeCode={activeCode}
              codeInput={codeInput}
              presetCodes={presetCodes}
              locationName={location.name}
              stdName={stdName}
              currentAqi={currentAqi}
              aqiDetail={aqiDetail}
              thresholdExceeded={thresholdExceeded}
              outdoorWindow={outdoor.suggestedWindow}
              ventilation={ventilation}
              onCodeInputChange={setCodeInput}
              onJoinSubmit={handleJoinSociety}
              onJoinPreset={joinCodeDirect}
              onLeaveSociety={handleLeaveSociety}
            />
            <ImpactCounter
              society={society}
              activeCode={activeCode}
              loggedActions={loggedActions}
              onQuickLogChoice={handleQuickLogChoice}
            />
          </section>

          <section
            aria-label="Open burning incident tracker"
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <BurningMap
              societyName={society.name}
              activeCode={activeCode}
              reports={reports}
              pinCoords={pinCoords}
              onPinMove={setPinCoords}
              onFlagAbuse={handleFlagAbuse}
            />
            <ReportForm
              burnCategory={burnCategory}
              burnLocation={burnLocation}
              burnDesc={burnDesc}
              photoDataUrl={photoDataUrl}
              isSubmittingBurn={isSubmittingBurn}
              onCategoryChange={setBurnCategory}
              onLocationChange={setBurnLocation}
              onDescChange={setBurnDesc}
              onPhotoUpload={handlePhotoUpload}
              onSubmit={handleSubmitBurnReport}
            />
          </section>
        </>
      )}
    </div>
  );
}

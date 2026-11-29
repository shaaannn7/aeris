"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Home,
  Sun,
  Leaf,
} from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";
import { DailyPlan, DailyPlanItem } from "@/types/environment";
import { isValidDailyPlan } from "@/lib/validation/plan-guard";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { ImpactBreakdownCard } from "@/components/plan/ImpactBreakdownCard";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import {
  formatStandardName,
  getVentilationAdvice,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

function DailyPlanSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your daily plan" className="space-y-6">
      <h1 className="sr-only">Your Daily Plan</h1>
      <div className="space-y-2">
        <div className="h-4 w-48 rounded-full bg-white/[0.06] animate-pulse" />
        <div className="h-10 w-80 max-w-full rounded-2xl bg-white/[0.08] animate-pulse" />
        <div className="h-4 w-full max-w-xl rounded-full bg-white/[0.05] animate-pulse" />
      </div>
      <div className="h-12 w-full rounded-2xl bg-white/[0.04] animate-pulse" />
      <div className="space-y-4">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="atmosphere-card rounded-3xl p-6 space-y-3 border border-white/[0.07]"
          >
            <div className="flex items-center gap-2">
              <div className="h-5 w-24 rounded-full bg-white/[0.08] animate-pulse" />
              <div className="h-5 w-28 rounded-full bg-accent/15 animate-pulse" />
            </div>
            <div className="h-6 w-2/3 rounded-xl bg-white/[0.08] animate-pulse" />
            <div className="h-4 w-full rounded-lg bg-white/[0.05] animate-pulse" />
            <div className="h-16 w-full rounded-2xl bg-white/[0.03] animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DailyPlanPage() {
  const {
    snapshot,
    user,
    location,
    aqiStandard,
    language,
    setLanguage,
    dailyPlan,
    setDailyPlan,
    togglePlanItemCompleted,
    showToast,
  } = useAerisStore();

  const [isAiRefining, setIsAiRefining] = useState(false);
  const [aiStatusTag, setAiStatusTag] = useState<"gemini" | "fallback">("fallback");
  const [rateLimitMessage, setRateLimitMessage] = useState<string | null>(null);
  const attemptedKeyRef = useRef<string>("");
  const t = getLocaleStrings(language);

  // Instant deterministic rule-based plan ensures zero blank content while AI refines or if unavailable
  const computedPlan = useMemo(() => {
    if (!snapshot) return null;
    return generateDailyPlan(snapshot, { ...user, language }, aqiStandard);
  }, [snapshot, user, language, aqiStandard]);

  const validStoredPlan = useMemo(() => {
    if (
      dailyPlan &&
      dailyPlan.city === location.name &&
      Array.isArray(dailyPlan.items) &&
      dailyPlan.items.length > 0 &&
      dailyPlan.items.every((it) => Boolean(it.section && it.activity))
    ) {
      return dailyPlan;
    }
    return null;
  }, [dailyPlan, location.name]);

  const activePlan = validStoredPlan ?? computedPlan;

  const triggerPlanGeneration = useCallback(
    async (manual = false) => {
      if (!snapshot) return;
      setIsAiRefining(true);
      setRateLimitMessage(null);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch("/api/v1/plans/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            city: location.name,
            lat: location.latitude,
            lon: location.longitude,
            preferredStandard: aqiStandard,
            lifestyle: user.lifestyle,
            householdSize: user.householdSize,
            householdFocus: user.householdFocus,
            commuteType: user.commuteType,
            commuteDistanceKm: user.commuteDistanceKm,
            areaType: user.areaType,
            healthFlags: user.healthFlags,
            cookingFuel: user.cookingFuel === "Solid Fuel / Wood" ? "biomass" : "lpg",
            hasPurifier: user.hasPurifier,
            purifierRoomSizeSqm: user.purifierRoomSizeSqm,
            budgetLevel: user.budgetLevel,
            language,
            familyStatus: user.familyStatus || "Everyone home",
            priorities: user.environmentalPriorities,
          }),
        });
        if (res.status === 429) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          const friendly =
            errBody.error ||
            "Too many daily plan refreshes right now. Please wait a minute before regenerating again.";
          setAiStatusTag("fallback");
          setRateLimitMessage(friendly);
          if (computedPlan) {
            setDailyPlan(computedPlan);
          }
          showToast(friendly, { tone: "info" });
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const aiPlan: unknown = await res.json();
        if (isValidDailyPlan(aiPlan)) {
          const typedPlan = aiPlan as DailyPlan & { provider?: string };
          setDailyPlan(typedPlan);
          const usedGemini = typedPlan.provider === "gemini";
          setAiStatusTag(usedGemini ? "gemini" : "fallback");
          if (manual) {
            showToast(
              usedGemini
                ? "Plan refined with Google Gemini explanations."
                : "Basic plan ready (AI unavailable — using local rules).",
              { tone: usedGemini ? "success" : "info" }
            );
          }
        } else {
          setAiStatusTag("fallback");
        }
      } catch {
        // Fall back silently within 1s to instant deterministic plan
        setAiStatusTag("fallback");
        if (computedPlan) {
          setDailyPlan(computedPlan);
        }
        if (manual) {
          showToast("Showing basic rule-based plan (AI unavailable).", { tone: "info" });
        }
      } finally {
        clearTimeout(timer);
        setIsAiRefining(false);
      }
    },
    [
      snapshot,
      location.name,
      location.latitude,
      location.longitude,
      aqiStandard,
      user.lifestyle,
      user.householdSize,
      user.householdFocus,
      user.commuteType,
      user.commuteDistanceKm,
      user.areaType,
      user.healthFlags,
      user.cookingFuel,
      user.hasPurifier,
      user.purifierRoomSizeSqm,
      user.budgetLevel,
      user.familyStatus,
      user.environmentalPriorities,
      language,
      computedPlan,
      setDailyPlan,
      showToast,
    ]
  );

  useEffect(() => {
    if (!snapshot) return;
    const key = `${location.name}_${aqiStandard}_${language}_${user.familyStatus || "Everyone home"}`;
    if (attemptedKeyRef.current === key) return;
    attemptedKeyRef.current = key;
    if (!validStoredPlan) {
      triggerPlanGeneration(false);
    } else if (validStoredPlan.isAiGenerated) {
      setAiStatusTag("gemini");
    } else {
      setAiStatusTag("fallback");
    }
  }, [
    snapshot,
    location.name,
    aqiStandard,
    language,
    user.familyStatus,
    validStoredPlan,
    triggerPlanGeneration,
  ]);

  if (!snapshot || !activePlan) {
    return <DailyPlanSkeleton />;
  }

  const roundedAqi = Math.round(snapshot.aqi);
  const stdName = formatStandardName(aqiStandard);
  const aqiDetail = getAQIDetail(roundedAqi, aqiStandard);
  const cpcbEquiv = toCpcbEquivalentAqi(roundedAqi, aqiStandard, snapshot.pollutants.cpcb_aqi);
  const ventilation = getVentilationAdvice(cpcbEquiv);
  const completedCount = activePlan.items.filter((i) => i.completed).length;

  const sections: Array<{
    key: "routine" | "hacks" | "alternatives";
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: "routine",
      title: t.routinesSectionTitle,
      subtitle: "Timed outdoor & school slots aligned to atmospheric dispersion",
      icon: Sun,
    },
    {
      key: "hacks",
      title: t.hacksSectionTitle,
      subtitle: "Practical indoor filtration, sealing & stove ventilation matched to your budget",
      icon: Home,
    },
    {
      key: "alternatives",
      title: t.alternativesSectionTitle,
      subtitle: "Shared-air commute shifts and zero-burning neighbourhood habits",
      icon: Leaf,
    },
  ];

  const shareText = encodeURIComponent(
    `*AERIS Family Plan — ${location.name}* (${stdName} ${roundedAqi} • ${aqiDetail.label})\n` +
      `${ventilation.shortAdvice}\n` +
      activePlan.items
        .slice(0, 3)
        .map((it) => `• ${it.activity} (${it.suggestedTiming})`)
        .join("\n")
  );

  const renderPlanCard = (item: DailyPlanItem) => (
    <article
      key={item.id}
      className={`atmosphere-card rounded-3xl p-5 sm:p-6 transition-opacity ${
        item.completed ? "opacity-75" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => togglePlanItemCompleted(item.id)}
            aria-label={`Mark "${item.activity}" as ${item.completed ? "incomplete" : "done"}`}
            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center rounded-full text-accent hover:bg-white/[0.05] shrink-0"
          >
            {item.completed ? (
              <CheckCircle2 className="w-5 h-5 text-accent" aria-hidden="true" />
            ) : (
              <Circle className="w-5 h-5 text-foreground-muted" aria-hidden="true" />
            )}
          </button>

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-foreground-secondary">
              <span className="px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08]">
                {item.suggestedTiming}
              </span>
              {item.impactBadge && (
                <span className="px-2 py-0.5 rounded-full bg-accent/15 border border-accent/30 text-accent font-semibold">
                  {item.impactBadge}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full bg-white/[0.04] text-foreground-muted">
                Cost: {item.estimatedCost}
              </span>
            </div>

            <h3
              className={`text-base font-semibold text-foreground ${
                item.completed ? "line-through text-foreground-secondary" : ""
              }`}
            >
              {item.activity}
            </h3>
            <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
              {item.explanation}
            </p>
            <p className="text-[11px] text-foreground-muted">{item.environmentalContext}</p>
          </div>
        </div>
      </div>

      <ImpactBreakdownCard
        exposureImpact={item.exposureImpact || item.directImpact}
        emissionImpact={item.emissionImpact}
        calculationDetail={item.calculationDetail}
        language={language}
      />
    </article>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-accent">
            <span>
              Code Calculates • {completedCount}/{activePlan.items.length} done
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-foreground-secondary text-[11px]">
              {aiStatusTag === "gemini" ? "AI-explained · Gemini" : "Basic plan · AI unavailable"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Your Daily Plan in{" "}
            <span className="font-serif italic font-normal text-accent">{location.name}</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary max-w-2xl">
            {activePlan.generalSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div role="group" aria-label="Language" className="lg-glass-dock p-0.5 rounded-full flex">
            {(["en", "hi"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setDailyPlan(null);
                  setLanguage(lang);
                }}
                className={`px-3 min-h-[44px] sm:min-h-[38px] rounded-full text-xs font-semibold ${
                  language === lang ? "bg-accent text-background" : "text-foreground-secondary"
                }`}
              >
                {lang === "en" ? "EN" : "हिंदी"}
              </button>
            ))}
          </div>

          <a
            href={`https://wa.me/?text=${shareText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-semibold"
          >
            <MessageCircle className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            disabled={isAiRefining}
            {...liquidPointerProps}
            onClick={() => triggerPlanGeneration(true)}
            className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-4 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isAiRefining ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>
              {isAiRefining ? (
                "Refining..."
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                  Regenerate
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Persistent Health Disclaimer */}
      <div className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.07] px-4 py-3 flex items-start gap-2.5 text-xs text-foreground-secondary">
        <ShieldAlert className="w-4 h-4 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.disclaimerShort}</span>
      </div>

      {rateLimitMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-xs text-foreground"
        >
          {rateLimitMessage}
        </div>
      )}

      {/* Grouped Sections A, B, C */}
      {sections.map((sec) => {
        const SecIcon = sec.icon;
        const secItems = activePlan.items.filter((item) => item.section === sec.key);
        if (secItems.length === 0) return null;

        return (
          <section key={sec.key} aria-label={sec.title} className="space-y-3.5">
            <div className="flex items-center gap-2.5 pt-1">
              <div className="w-8 h-8 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
                <SecIcon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground">{sec.title}</h2>
                <p className="text-xs text-foreground-muted">{sec.subtitle}</p>
              </div>
            </div>

            <div className="space-y-3.5">{secItems.map(renderPlanCard)}</div>
          </section>
        );
      })}
    </div>
  );
}

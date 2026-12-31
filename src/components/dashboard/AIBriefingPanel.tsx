"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Users,
  Share2,
  Check,
  CloudFog,
} from "lucide-react";
import { EnvironmentalSnapshot, UserPreferences } from "@/types/environment";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { getVentilationAdvice } from "@/services/environment/cpcb-aqi";
import { assessWinterSmogAndCommunity } from "@/services/environment/winter-smog-engine";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

interface AIBriefingPanelProps {
  snapshot: EnvironmentalSnapshot;
  user?: Partial<UserPreferences>;
}

export function AIBriefingPanel({ snapshot, user }: AIBriefingPanelProps) {
  const [copied, setCopied] = useState(false);
  const detail = getAQIDetail(snapshot.aqi, snapshot.aqiStandard);
  const ventAdvice = getVentilationAdvice(snapshot.aqi);
  const smog = assessWinterSmogAndCommunity(snapshot, user);

  const isElevated = snapshot.aqi > 100;

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(smog.shareableBulletin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(smog.shareableBulletin)}`;

  return (
    <section
      aria-label="Daily family and community smog guidance"
      className="atmosphere-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground leading-tight">
                Family Smog Shield
              </h2>
              <p className="text-xs text-foreground-muted mt-0.5 leading-snug">
                {user?.householdFocus || "Family Care"} • {smog.severity}
              </p>
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap shrink-0"
            style={{
              color: detail.colorHex,
              backgroundColor: `${detail.colorHex}16`,
              borderColor: `${detail.colorHex}38`,
            }}
          >
            {isElevated ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{smog.isWinterSmogAlert ? "Smog Advisory" : "Clearer Air"}</span>
          </span>
        </div>

        {/* Thermal Dispersion / Inversion Context */}
        <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
          {smog.thermalExplanation}
        </p>

        {/* Family Protection Advice + Ventilation Rule */}
        <div className="atmosphere-well rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-accent">
            <CloudFog className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Home air &amp; household care</span>
          </div>
          <p className="text-xs sm:text-sm text-foreground leading-relaxed">
            {smog.familyAdvisory}
          </p>
          {!smog.familyAdvisory
            .toLowerCase()
            .includes(ventAdvice.shortAdvice.slice(0, 18).toLowerCase()) && (
            <p className="text-xs text-foreground-secondary leading-relaxed pt-1 border-t border-white/[0.06]">
              {ventAdvice.shortAdvice}
            </p>
          )}
        </div>

        {/* Direct Community & Choice Impact */}
        <div className="atmosphere-well rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-foreground-secondary">
            <Users className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>Community action &amp; shared air</span>
          </div>
          <p className="text-xs text-foreground-secondary leading-relaxed">
            {smog.directChoiceImpact}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            {...liquidPointerProps}
            onClick={handleCopyBrief}
            aria-label="Copy family and community smog advisory"
            className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full text-xs font-medium text-foreground-secondary hover:text-foreground"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span className="text-accent">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-foreground-muted" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            {...liquidPointerProps}
            className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full text-xs font-medium text-accent"
          >
            <span>WhatsApp</span>
          </a>
        </div>

        <Link
          href="/dashboard/assistant"
          {...liquidPointerProps}
          className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full text-xs font-medium"
        >
          <span>Ask AI Coach</span>
          <ArrowRight className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

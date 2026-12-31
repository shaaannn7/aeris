"use client";

import React from "react";
import { CheckCircle2, ShieldAlert, Users } from "lucide-react";
import { COMMUNITY_COPY, SocietyGroupExtended } from "@/config/community";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { getVentilationAdvice } from "@/services/environment/cpcb-aqi";

type AQIDetailInfo = ReturnType<typeof getAQIDetail>;

interface SocietyPanelEmptyProps {
  locationName: string;
  codeInput: string;
  citySuggestedCode: string | null;
  presetCodes: string[];
  stdName: string;
  currentAqi: number;
  aqiDetail: AQIDetailInfo;
  outdoorWindow: string;
  ventilation: ReturnType<typeof getVentilationAdvice>;
  onCodeInputChange: (val: string) => void;
  onJoinSubmit: (e: React.FormEvent) => void;
  onJoinPreset: (code: string) => void;
}

/** Empty-state panel prompting the household to join/create an RWA society code or preview a city sample directory. */
export function SocietyEmptyPanel({
  locationName,
  codeInput,
  citySuggestedCode,
  presetCodes,
  stdName,
  currentAqi,
  aqiDetail,
  outdoorWindow,
  ventilation,
  onCodeInputChange,
  onJoinSubmit,
  onJoinPreset,
}: SocietyPanelEmptyProps) {
  return (
    <section
      aria-label="Join or create your society"
      className="atmosphere-card rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>No society joined yet for {locationName}</span>
          </div>
          <h2 className="text-xl font-semibold text-foreground">{COMMUNITY_COPY.emptyHeading}</h2>
          <p className="text-xs sm:text-sm text-foreground-secondary max-w-xl">
            {COMMUNITY_COPY.emptySubheading}
          </p>
        </div>
      </div>

      <form onSubmit={onJoinSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
        <label htmlFor="empty-society-code" className="sr-only">
          Society or RWA code
        </label>
        <input
          id="empty-society-code"
          type="text"
          value={codeInput}
          onChange={(e) => onCodeInputChange(e.target.value)}
          placeholder={`e.g. ${locationName.toUpperCase().replace(/\s+/g, "-")}-BLOCK-A`}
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
          <span>{COMMUNITY_COPY.sampleDirPrefix}</span>
          <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-[10px] font-medium text-foreground-secondary">
            Sample data
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {citySuggestedCode && (
            <button
              type="button"
              onClick={() => onJoinPreset(citySuggestedCode)}
              className="px-3.5 min-h-[40px] rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/35"
            >
              Preview {locationName}: {citySuggestedCode} (Sample data)
            </button>
          )}
          {presetCodes
            .filter((c) => c !== citySuggestedCode)
            .map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onJoinPreset(c)}
                className="px-3 min-h-[40px] rounded-full text-xs font-medium bg-white/[0.03] text-foreground-secondary border border-white/[0.08] hover:text-foreground"
              >
                {c} (Sample data)
              </button>
            ))}
        </div>
      </div>

      <div className="atmosphere-well rounded-2xl p-4 text-xs text-foreground-secondary">
        <strong className="text-foreground">Daily Brief ({locationName}):</strong> {stdName}{" "}
        {currentAqi} ({aqiDetail.label}) • Best outdoor window:{" "}
        <strong className="text-foreground">{outdoorWindow}</strong>. {ventilation.shortAdvice}
      </div>
    </section>
  );
}

interface SocietyPanelProps {
  society: SocietyGroupExtended;
  isLoading: boolean;
  activeCode: string;
  codeInput: string;
  presetCodes: string[];
  locationName: string;
  stdName: string;
  currentAqi: number;
  aqiDetail: AQIDetailInfo;
  thresholdExceeded: boolean;
  outdoorWindow: string;
  ventilation: ReturnType<typeof getVentilationAdvice>;
  onCodeInputChange: (val: string) => void;
  onJoinSubmit: (e: React.FormEvent) => void;
  onJoinPreset: (code: string) => void;
  onLeaveSociety: () => void;
}

/** Active RWA society header, code switcher, preset pills, and smog threshold alert banner. */
export function SocietyPanel({
  society,
  isLoading,
  activeCode,
  codeInput,
  presetCodes,
  locationName,
  stdName,
  currentAqi,
  aqiDetail,
  thresholdExceeded,
  outdoorWindow,
  ventilation,
  onCodeInputChange,
  onJoinSubmit,
  onJoinPreset,
  onLeaveSociety,
}: SocietyPanelProps) {
  return (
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
            onClick={onLeaveSociety}
            className="text-[11px] text-foreground-secondary hover:text-foreground underline"
          >
            Switch / Leave
          </button>
        </div>
      </div>

      <form onSubmit={onJoinSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <label htmlFor="society-code-input" className="sr-only">
          Enter society or RWA code
        </label>
        <input
          id="society-code-input"
          type="text"
          value={codeInput}
          onChange={(e) => onCodeInputChange(e.target.value)}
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
            onClick={() => onJoinPreset(c)}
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
          <ShieldAlert className="w-5 h-5 text-aeris-danger shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-foreground">
            {thresholdExceeded
              ? `Shared Society Alert: ${locationName} crossed CPCB ${society.alertThresholdAqi} (${stdName} ${currentAqi} • ${aqiDetail.label})`
              : `Below society alert threshold (${stdName} ${currentAqi} • ${aqiDetail.label})`}
          </p>
          <p className="text-foreground-secondary leading-relaxed">
            Daily Brief: Best outdoor window is{" "}
            <strong className="text-foreground">{outdoorWindow}</strong>. {ventilation.shortAdvice}
          </p>
        </div>
      </div>
    </div>
  );
}

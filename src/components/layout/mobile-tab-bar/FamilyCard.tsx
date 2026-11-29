"use client";

import React from "react";
import Link from "next/link";
import { Check, HeartPulse, Home, X } from "lucide-react";
import {
  FAMILY_STATUS_OPTIONS,
  HEALTH_FLAG_LABELS,
  MOBILE_DOCK_COPY,
} from "@/config/mobile-navigation";
import { AppLanguage, FamilyStatus, HealthFlag, UserPreferences } from "@/types/environment";

interface FamilyCardProps {
  user: UserPreferences;
  userInitials: string;
  activeFlags: HealthFlag[];
  currentFamilyStatus: FamilyStatus;
  language: AppLanguage;
  onClose: () => void;
  onUpdateStatus: (status: FamilyStatus) => void;
  onSetLanguage: (lang: AppLanguage) => void;
  onNavigateSettings: () => void;
}

/** Expanded mobile Family card showing health sensitivity flags, today's household status switcher, and language controls. */
export function FamilyCard({
  user,
  userInitials,
  activeFlags,
  currentFamilyStatus,
  language,
  onClose,
  onUpdateStatus,
  onSetLanguage,
  onNavigateSettings,
}: FamilyCardProps) {
  return (
    <div className="px-4 pb-4 pt-1 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-xs font-semibold text-accent shrink-0">
            {userInitials}
          </div>
          <div className="min-w-0">
            <h2
              id="mobile-family-card-title"
              className="text-sm font-semibold text-foreground truncate"
            >
              {user.name}
            </h2>
            <p className="text-[11px] text-foreground-secondary truncate">
              {user.householdSize} members • {user.householdFocus || "Family"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close family card"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-foreground-secondary hover:text-foreground shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Household Summary: Sensitive flags + dedicated Home row */}
      <div className="rounded-2xl bg-[#161e24] border border-white/[0.09] p-3 space-y-2.5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground">
            <HeartPulse className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>{MOBILE_DOCK_COPY.sensitiveFlagsLabel}</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {activeFlags.length > 0 ? (
              activeFlags.map((flag) => (
                <span
                  key={flag}
                  className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[11px] font-medium text-foreground"
                >
                  {HEALTH_FLAG_LABELS[flag] || flag}
                </span>
              ))
            ) : (
              <span className="text-[11px] text-foreground-muted">
                {MOBILE_DOCK_COPY.noFlagsLabel}
              </span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Home className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>{MOBILE_DOCK_COPY.homeSummaryLabel}</span>
          </span>
          <span className="text-foreground-secondary text-right">
            {user.hasPurifier ? "HEPA purifier" : "No purifier"} •{" "}
            {user.cookingFuel || "LPG / Induction"}
          </span>
        </div>
      </div>

      {/* Status Menu (updates plan context) */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-medium text-foreground-secondary block">
          {MOBILE_DOCK_COPY.todayStatusLabel}
        </span>
        <div role="radiogroup" aria-label="Household today status" className="space-y-1.5">
          {FAMILY_STATUS_OPTIONS.map((opt) => {
            const checked = currentFamilyStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => onUpdateStatus(opt.value)}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  checked
                    ? "bg-accent/18 border-accent/45 text-[#b6f8d7]"
                    : "bg-[#171f26] border-white/[0.1] text-[#b8c4bf]"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">{opt.value}</div>
                  <div className="text-[11px] text-foreground-secondary leading-snug">
                    {opt.sublabel}
                  </div>
                </div>
                {checked && <Check className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Language + Edit Profile */}
      <div className="flex items-center gap-2 pt-1">
        <div
          role="group"
          aria-label="App language"
          className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] shrink-0"
        >
          {(["en", "hi"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              aria-pressed={language === lang}
              onClick={() => onSetLanguage(lang)}
              className={`min-h-[44px] min-w-[48px] px-2.5 rounded-lg text-xs font-semibold ${
                language === lang
                  ? "bg-accent text-[#06130C]"
                  : "text-foreground-secondary hover:text-foreground"
              }`}
            >
              {lang === "en" ? "EN" : "हिंदी"}
            </button>
          ))}
        </div>

        <Link
          href="/dashboard/settings"
          onClick={onNavigateSettings}
          className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.14] text-xs font-semibold text-foreground inline-flex items-center justify-center text-center"
        >
          {MOBILE_DOCK_COPY.editProfileLabel}
        </Link>
      </div>
    </div>
  );
}

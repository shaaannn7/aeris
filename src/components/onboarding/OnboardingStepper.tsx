"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldAlert, Sparkles, Wind } from "lucide-react";
import { AppLanguage } from "@/types/environment";
import { ONBOARDING_COPY, TOTAL_ONBOARDING_STEPS } from "@/config/onboarding";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { SkipToMainLink } from "@/components/ui/SkipToMainLink";

interface OnboardingStepperProps {
  step: number;
  language: AppLanguage;
  isSaving: boolean;
  onSetLanguage: (lang: AppLanguage) => void;
  onSkip: () => void;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
  children: React.ReactNode;
}

/** Shared onboarding chrome: top language/skip bar, 4-step progress meter, card container, footer nav, and disclaimer. */
export function OnboardingStepper({
  step,
  language,
  isSaving,
  onSetLanguage,
  onSkip,
  onBack,
  onNext,
  onFinish,
  children,
}: OnboardingStepperProps) {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground px-4 py-8 sm:py-12">
      <SkipToMainLink />
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Top Bar: Brand + Language + Skip */}
        <header className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="w-8 h-8 rounded-full bg-accent/15 border border-accent/35 flex items-center justify-center text-accent">
              <Wind className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>AERIS</span>
          </Link>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Language"
              className="lg-glass-dock p-0.5 rounded-full flex"
            >
              {(["en", "hi"] as AppLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onSetLanguage(lang)}
                  className={`px-3 min-h-[36px] rounded-full text-xs font-semibold ${
                    language === lang ? "bg-accent text-background" : "text-foreground-secondary"
                  }`}
                >
                  {lang === "en" ? "EN" : "हिंदी"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onSkip}
              className="text-xs font-medium text-foreground-secondary hover:text-accent px-3 min-h-[44px]"
            >
              Skip for now &rarr;
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="space-y-6 focus:outline-none">
          {/* Heading & Step Progress */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-accent font-semibold">
              <span>
                Step {step} of {TOTAL_ONBOARDING_STEPS}
              </span>
              <span>{ONBOARDING_COPY.subBadge}</span>
            </div>
            <div className="grid grid-cols-4 gap-2" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className={`h-1.5 rounded-full transition-colors ${
                    n <= step ? "bg-accent" : "bg-white/[0.1]"
                  }`}
                />
              ))}
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground pt-1">
              Shape AERIS around your{" "}
              <span className="font-serif italic font-normal text-accent">family&apos;s air</span>
            </h1>
            <p className="text-xs sm:text-sm text-foreground-secondary">
              {ONBOARDING_COPY.introDescription}
            </p>
          </div>

          {/* Step Content & Navigation */}
          <div className="atmosphere-card rounded-3xl p-5 sm:p-7 space-y-6">
            {children}

            <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-xs font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back</span>
                </button>
              ) : (
                <span />
              )}

              {step < TOTAL_ONBOARDING_STEPS ? (
                <button
                  type="button"
                  {...liquidPointerProps}
                  onClick={onNext}
                  className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-6 min-h-[46px] rounded-full text-sm font-semibold"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSaving}
                  {...liquidPointerProps}
                  onClick={onFinish}
                  className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-6 min-h-[46px] rounded-full text-sm font-semibold disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{isSaving ? "Saving..." : "Build my family's plan"}</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-foreground-muted text-center flex items-center justify-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{ONBOARDING_COPY.medicalDisclaimer}</span>
          </p>
        </main>
      </div>
    </div>
  );
}

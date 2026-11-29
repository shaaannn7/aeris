"use client";

import React, { useState } from "react";
import { Calculator, ChevronDown, HeartPulse, Leaf } from "lucide-react";
import { AppLanguage, ImpactCalculationProof } from "@/types/environment";
import { getLocaleStrings } from "@/lib/i18n/strings";

interface ImpactBreakdownCardProps {
  exposureImpact?: string;
  emissionImpact?: string;
  calculationDetail?: ImpactCalculationProof;
  language?: AppLanguage;
}

export function ImpactBreakdownCard({
  exposureImpact,
  emissionImpact,
  calculationDetail,
  language = "en",
}: ImpactBreakdownCardProps) {
  const [expanded, setExpanded] = useState(false);
  const t = getLocaleStrings(language);

  if (!exposureImpact && !emissionImpact && !calculationDetail) {
    return null;
  }

  return (
    <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {exposureImpact && (
          <div className="rounded-xl bg-accent/[0.07] border border-accent/20 px-3 py-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-accent">
              <HeartPulse className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.ExposureImpactLabel}</span>
            </div>
            <p className="text-xs text-foreground leading-relaxed">{exposureImpact}</p>
          </div>
        )}

        {emissionImpact && (
          <div className="rounded-xl bg-amber-300/[0.07] border border-amber-300/20 px-3 py-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
              <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.EmissionImpactLabel}</span>
            </div>
            <p className="text-xs text-foreground leading-relaxed">{emissionImpact}</p>
          </div>
        )}
      </div>

      {calculationDetail && (
        <div className="pt-0.5">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent/80 min-h-[44px] sm:min-h-[34px] py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          >
            <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.howWeCalculated}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {expanded && (
            <div className="mt-2 rounded-xl border border-white/[0.08] bg-background/75 p-3.5 space-y-2 text-xs text-foreground-secondary">
              <p className="font-medium text-foreground">{calculationDetail.formula}</p>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {calculationDetail.inputs.map((inp, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-2.5 py-1.5"
                  >
                    <dt className="text-[11px] text-foreground-muted">{inp.label}</dt>
                    <dd className="text-xs font-medium text-foreground tabular-nums">
                      {inp.value}
                    </dd>
                  </div>
                ))}
              </dl>
              {calculationDetail.explanation && (
                <p className="text-foreground-secondary leading-relaxed">
                  {calculationDetail.explanation}
                </p>
              )}
              {calculationDetail.sourceNote && (
                <p className="text-[11px] text-foreground-muted">
                  Reference: {calculationDetail.sourceNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

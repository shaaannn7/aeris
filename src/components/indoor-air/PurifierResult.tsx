"use client";

import React from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { INDOOR_AIR_COPY } from "@/config/indoor-air";
import { IndoorGuidanceResult } from "@/types/environment";

interface PurifierResultProps {
  guidance: IndoorGuidanceResult;
}

/** Renders room-specific purifier sizing actions and placement/filter maintenance tips. */
export function PurifierResult({ guidance }: PurifierResultProps) {
  return (
    <section aria-label="Home care recommendations" className="space-y-3">
      <h2 className="text-base font-semibold text-foreground">
        {INDOOR_AIR_COPY.recommendationsHeading}
      </h2>
      {guidance.recommendations.map((rec) => (
        <div key={rec.title} className="atmosphere-card rounded-3xl p-5 sm:p-6 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-semibold text-foreground">{rec.title}</h3>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                rec.importance === "High"
                  ? "bg-aeris-warning/15 text-aeris-warning border-aeris-warning/30"
                  : "bg-accent/15 text-accent border-accent/30"
              }`}
            >
              {rec.importance === "High" ? "Priority" : "Helpful"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
            {rec.details}
          </p>
        </div>
      ))}

      <div className="atmosphere-card rounded-3xl p-5 sm:p-6 flex items-start gap-3">
        <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>{INDOOR_AIR_COPY.filterCareTitle}</span>
          </h3>
          <p className="text-xs text-foreground-secondary leading-relaxed">
            {guidance.purifierPlacementTip} {guidance.filterMaintenanceAdvice}
          </p>
        </div>
      </div>
    </section>
  );
}

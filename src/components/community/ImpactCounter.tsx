"use client";

import React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import {
  QUICK_SOCIETY_ACTIONS,
  SocietyGroupExtended,
  SocietyLoggedAction,
} from "@/config/community";

interface ImpactCounterProps {
  society: SocietyGroupExtended;
  activeCode: string;
  loggedActions: SocietyLoggedAction[];
  onQuickLogChoice: (label: string, co2eKg: number) => void;
}

/** Displays collective CO2e savings for the joined RWA society alongside one-tap quick action logging. */
export function ImpactCounter({
  society,
  activeCode,
  loggedActions,
  onQuickLogChoice,
}: ImpactCounterProps) {
  return (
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
          <span className="text-base font-normal text-foreground-secondary">kg CO₂e avoided</span>
        </div>
        <p className="text-xs text-foreground-secondary leading-relaxed">
          Computed by summing logged actions in{" "}
          <span className="text-foreground font-medium">{activeCode}</span>. Pre-seeded showcase
          logs are tagged &ldquo;Sample data&rdquo;.
        </p>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-medium text-foreground-muted block">
          Log your household action to society pool:
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {QUICK_SOCIETY_ACTIONS.map((item) => (
            <button
              key={item.actionTitle}
              type="button"
              onClick={() => onQuickLogChoice(item.actionTitle, item.co2eKg)}
              className="min-h-[44px] rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-accent/10 px-3 py-2 text-left text-xs text-foreground transition-colors"
            >
              {item.buttonLabel}
            </button>
          ))}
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
  );
}

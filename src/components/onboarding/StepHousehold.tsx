"use client";

import React from "react";
import { Check } from "lucide-react";
import { AGE_GROUP_OPTIONS, HEALTH_FLAG_OPTIONS } from "@/config/onboarding";
import { HealthFlag } from "@/types/environment";

interface StepHouseholdProps {
  name: string;
  householdSize: number;
  ageGroups: string[];
  healthFlags: HealthFlag[];
  onNameChange: (val: string) => void;
  onHouseholdSizeChange: (val: number) => void;
  onToggleAgeGroup: (grp: string) => void;
  onToggleHealthFlag: (flag: HealthFlag) => void;
}

/** Onboarding Step 2: family label, household headcount, age brackets, and health sensitivity flags. */
export function StepHousehold({
  name,
  householdSize,
  ageGroups,
  healthFlags,
  onNameChange,
  onHouseholdSizeChange,
  onToggleAgeGroup,
  onToggleHealthFlag,
}: StepHouseholdProps) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-foreground">
        2. Household members &amp; health sensitivity
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="fam-name" className="text-xs font-medium text-foreground-secondary">
            Your Name / Family Label
          </label>
          <input
            id="fam-name"
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="fam-size" className="text-xs font-medium text-foreground-secondary">
            People living at home ({householdSize})
          </label>
          <input
            id="fam-size"
            type="range"
            min={1}
            max={10}
            value={householdSize}
            onChange={(e) => onHouseholdSizeChange(Number(e.target.value))}
            className="w-full accent-accent min-h-[44px]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Age groups at home
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {AGE_GROUP_OPTIONS.map((grp) => {
            const active = ageGroups.includes(grp);
            return (
              <button
                key={grp}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleAgeGroup(grp)}
                className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border flex items-center justify-between ${
                  active
                    ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                    : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                }`}
              >
                <span>{grp}</span>
                {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Extra sensitivity flags (optional — tightens safety thresholds)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {HEALTH_FLAG_OPTIONS.map((item) => {
            const active = healthFlags.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleHealthFlag(item.id)}
                className={`min-h-[44px] px-3.5 rounded-2xl text-xs font-medium border flex items-center justify-between ${
                  active
                    ? "bg-amber-300/15 border-amber-300/45 text-amber-200 font-semibold"
                    : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                }`}
              >
                <span>{item.label}</span>
                {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

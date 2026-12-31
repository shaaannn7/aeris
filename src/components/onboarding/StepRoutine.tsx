"use client";

import React from "react";
import { BOOLEAN_WALK_OPTIONS, BUDGET_OPTIONS, COMMUTE_MODE_OPTIONS } from "@/config/onboarding";
import { BudgetLevel, UserPreferences } from "@/types/environment";

interface StepRoutineProps {
  commuteType: UserPreferences["commuteType"];
  commuteDistanceKm: number;
  morningWalkHabit: boolean;
  morningWalkTime: string;
  schoolRunTime: string;
  budgetLevel: BudgetLevel;
  societyCode: string;
  onCommuteTypeChange: (val: UserPreferences["commuteType"]) => void;
  onCommuteDistanceChange: (val: number) => void;
  onMorningWalkHabitChange: (val: boolean) => void;
  onMorningWalkTimeChange: (val: string) => void;
  onSchoolRunTimeChange: (val: string) => void;
  onBudgetLevelChange: (val: BudgetLevel) => void;
  onSocietyCodeChange: (val: string) => void;
}

/** Onboarding Step 4: commute mode & distance, walk/school schedule, clean-air budget, and RWA code. */
export function StepRoutine({
  commuteType,
  commuteDistanceKm,
  morningWalkHabit,
  morningWalkTime,
  schoolRunTime,
  budgetLevel,
  societyCode,
  onCommuteTypeChange,
  onCommuteDistanceChange,
  onMorningWalkHabitChange,
  onMorningWalkTimeChange,
  onSchoolRunTimeChange,
  onBudgetLevelChange,
  onSocietyCodeChange,
}: StepRoutineProps) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-foreground">
        4. Daily routine, commute &amp; budget
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label
            htmlFor="commute-sel"
            className="text-xs font-medium text-foreground-secondary block"
          >
            Usual Commute Mode
          </label>
          <select
            id="commute-sel"
            value={commuteType}
            onChange={(e) => onCommuteTypeChange(e.target.value as UserPreferences["commuteType"])}
            className="w-full min-h-[44px] rounded-2xl bg-[#161D21] border border-white/[0.12] px-3 text-sm text-foreground"
          >
            {COMMUTE_MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="commute-km"
            className="text-xs font-medium text-foreground-secondary block"
          >
            Daily round-trip distance: <strong>{commuteDistanceKm} km</strong>
          </label>
          <input
            id="commute-km"
            type="range"
            min={2}
            max={60}
            value={commuteDistanceKm}
            onChange={(e) => onCommuteDistanceChange(Number(e.target.value))}
            className="w-full accent-accent min-h-[44px]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-foreground-secondary block">
            Morning walk/exercise?
          </span>
          <div className="grid grid-cols-2 gap-2">
            {BOOLEAN_WALK_OPTIONS.map((opt) => (
              <button
                key={String(opt.val)}
                type="button"
                onClick={() => onMorningWalkHabitChange(opt.val)}
                className={`min-h-[44px] rounded-2xl text-xs font-medium border ${
                  morningWalkHabit === opt.val
                    ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                    : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="walk-time"
            className="text-xs font-medium text-foreground-secondary block"
          >
            Usual walk time
          </label>
          <input
            id="walk-time"
            type="text"
            value={morningWalkTime}
            onChange={(e) => onMorningWalkTimeChange(e.target.value)}
            className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3 text-sm text-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="school-time"
            className="text-xs font-medium text-foreground-secondary block"
          >
            School-run time
          </label>
          <input
            id="school-time"
            type="text"
            value={schoolRunTime}
            onChange={(e) => onSchoolRunTimeChange(e.target.value)}
            className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3 text-sm text-foreground"
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Indoor clean-air budget preference
        </span>
        <div className="grid grid-cols-3 gap-2.5">
          {BUDGET_OPTIONS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onBudgetLevelChange(b.id)}
              className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                budgetLevel === b.id
                  ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="onb-society"
          className="text-xs font-medium text-foreground-secondary block"
        >
          Housing society / RWA code (optional)
        </label>
        <input
          id="onb-society"
          type="text"
          value={societyCode}
          onChange={(e) => onSocietyCodeChange(e.target.value)}
          className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground"
        />
      </div>
    </div>
  );
}

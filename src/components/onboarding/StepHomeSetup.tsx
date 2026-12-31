"use client";

import React from "react";
import {
  BOOLEAN_PURIFIER_OPTIONS,
  COOKING_FUEL_OPTIONS,
  MASK_OPTIONS,
  VENTILATION_OPTIONS,
} from "@/config/onboarding";
import { HomeVentilationLevel, MaskType, UserPreferences } from "@/types/environment";

interface StepHomeSetupProps {
  ventilationLevel: HomeVentilationLevel;
  cookingFuel: NonNullable<UserPreferences["cookingFuel"]>;
  hasPurifier: boolean;
  roomSqm: number;
  masksOwned: MaskType;
  onVentilationChange: (val: HomeVentilationLevel) => void;
  onCookingFuelChange: (val: NonNullable<UserPreferences["cookingFuel"]>) => void;
  onHasPurifierChange: (val: boolean) => void;
  onRoomSqmChange: (val: number) => void;
  onMasksOwnedChange: (val: MaskType) => void;
}

/** Onboarding Step 3: indoor sealing/ventilation, cooking fuel, purifier presence, room size, and masks owned. */
export function StepHomeSetup({
  ventilationLevel,
  cookingFuel,
  hasPurifier,
  roomSqm,
  masksOwned,
  onVentilationChange,
  onCookingFuelChange,
  onHasPurifierChange,
  onRoomSqmChange,
  onMasksOwnedChange,
}: StepHomeSetupProps) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-foreground">3. Home setup &amp; protective gear</h2>

      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Window sealing &amp; ventilation
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {VENTILATION_OPTIONS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onVentilationChange(v)}
              className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                ventilationLevel === v
                  ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Primary cooking fuel
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {COOKING_FUEL_OPTIONS.map((fuel) => (
            <button
              key={fuel}
              type="button"
              onClick={() => onCookingFuelChange(fuel)}
              className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                cookingFuel === fuel
                  ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {fuel}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <span className="text-xs font-medium text-foreground-secondary block">
            HEPA air purifier at home?
          </span>
          <div className="grid grid-cols-2 gap-2">
            {BOOLEAN_PURIFIER_OPTIONS.map((opt) => (
              <button
                key={String(opt.val)}
                type="button"
                onClick={() => onHasPurifierChange(opt.val)}
                className={`min-h-[44px] rounded-2xl text-xs font-medium border ${
                  hasPurifier === opt.val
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
          <label htmlFor="room-sqm" className="text-xs font-medium text-foreground-secondary">
            Main bedroom size: <strong>{roomSqm} m²</strong> (~{Math.round(roomSqm * 10.764)} sq ft)
          </label>
          <input
            id="room-sqm"
            type="range"
            min={8}
            max={45}
            value={roomSqm}
            onChange={(e) => onRoomSqmChange(Number(e.target.value))}
            className="w-full accent-accent min-h-[44px]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Masks available at home
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MASK_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMasksOwnedChange(m)}
              className={`min-h-[44px] px-2.5 rounded-2xl text-xs font-medium border ${
                masksOwned === m
                  ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

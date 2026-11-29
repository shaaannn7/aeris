"use client";

import React from "react";
import { Home } from "lucide-react";
import { motion } from "framer-motion";
import { MotionTabPill } from "@/components/ui/MotionPrimitives";
import {
  INDOOR_AIR_COPY,
  INDOOR_COOKING_FUEL_OPTIONS,
  INDOOR_ROOM_TYPES,
  ROAD_PROXIMITY_OPTIONS,
} from "@/config/indoor-air";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { AERIS_SPRINGS } from "@/lib/ui/motion-tokens";
import { IndoorRoomAssessment } from "@/types/environment";

interface ToggleSwitchRowProps {
  label: string;
  checked: boolean;
  activeTrackClass: string;
  onToggle: () => void;
}

function ToggleSwitchRow({ label, checked, activeTrackClass, onToggle }: ToggleSwitchRowProps) {
  return (
    <button
      type="button"
      {...liquidPointerProps}
      aria-pressed={checked}
      onClick={onToggle}
      className="lg-btn lg-btn-glass w-full flex items-center justify-between gap-3 px-4 min-h-[50px] rounded-2xl text-xs font-medium text-left"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`w-12 h-7 rounded-full p-0.5 flex items-center transition-colors shrink-0 border border-white/15 shadow-inner ${
          checked ? `${activeTrackClass} justify-end` : "bg-black/35 justify-start"
        }`}
      >
        <motion.span
          layout
          transition={AERIS_SPRINGS.snappy}
          className="w-6 h-6 rounded-full bg-gradient-to-b from-white to-white/85 shadow-md block border border-white/60"
        />
      </span>
    </button>
  );
}

interface RoomFormProps {
  assessment: IndoorRoomAssessment;
  sqFtApprox: number;
  onUpdateAssessment: (updater: (prev: IndoorRoomAssessment) => IndoorRoomAssessment) => void;
}

/** Room parameters panel controlling room type, floor size, height, road proximity, cooking fuel, and indoor sources. */
export function RoomForm({ assessment, sqFtApprox, onUpdateAssessment }: RoomFormProps) {
  return (
    <section
      aria-label="Room details"
      className="lg:col-span-5 atmosphere-card rounded-3xl p-6 space-y-5"
    >
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent">
          <Home className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">{INDOOR_AIR_COPY.formTitle}</h2>
          <p className="text-xs text-foreground-muted">{INDOOR_AIR_COPY.formSubtitle}</p>
        </div>
      </div>

      {/* Room Type Liquid Glass Pills */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">Room Type</span>
        <div className="flex flex-wrap gap-2">
          {INDOOR_ROOM_TYPES.map((type) => {
            const active = assessment.roomType === type;
            return (
              <button
                key={type}
                type="button"
                {...liquidPointerProps}
                aria-pressed={active}
                onClick={() => onUpdateAssessment((prev) => ({ ...prev, roomType: type }))}
                className={`lg-btn px-3.5 min-h-[38px] rounded-full text-xs font-medium ${
                  active ? "lg-btn-prominent font-semibold" : "lg-btn-glass"
                }`}
              >
                <span>{type}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Room Floor Size */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <label htmlFor="room-area" className="font-medium text-foreground-secondary">
            Floor Size
          </label>
          <span className="font-semibold text-foreground tabular-nums">
            {assessment.roomAreaSqMeters} m² (~{sqFtApprox} sq ft)
          </span>
        </div>
        <input
          id="room-area"
          type="range"
          min={6}
          max={80}
          step={1}
          value={assessment.roomAreaSqMeters}
          onChange={(e) =>
            onUpdateAssessment((prev) => ({
              ...prev,
              roomAreaSqMeters: Number(e.target.value),
            }))
          }
          className="w-full"
        />
      </div>

      {/* Ceiling Height */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <label htmlFor="ceiling-height" className="font-medium text-foreground-secondary">
            Ceiling Height
          </label>
          <span className="font-semibold text-foreground tabular-nums">
            {assessment.ceilingHeightMeters.toFixed(1)} m
          </span>
        </div>
        <input
          id="ceiling-height"
          type="range"
          min={2.2}
          max={4.5}
          step={0.1}
          value={assessment.ceilingHeightMeters}
          onChange={(e) =>
            onUpdateAssessment((prev) => ({
              ...prev,
              ceilingHeightMeters: Number(e.target.value),
            }))
          }
          className="w-full"
        />
      </div>

      {/* Road Proximity */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          How close is main road traffic?
        </span>
        <div
          role="group"
          aria-label="How close is main road traffic?"
          className="lg-glass-dock grid grid-cols-3 gap-1 p-1 rounded-2xl"
        >
          {ROAD_PROXIMITY_OPTIONS.map((opt) => {
            const active = assessment.roadProximity === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onUpdateAssessment((prev) => ({ ...prev, roadProximity: opt.value }))
                }
                className={`lg-segment relative px-2 min-h-[38px] rounded-xl text-[11px] font-medium text-center ${
                  active ? "text-[#a9f5d0] font-semibold" : ""
                }`}
              >
                {active && (
                  <MotionTabPill
                    layoutId="road-proximity-pill"
                    variant="mint"
                    className="rounded-xl"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cooking Fuel */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Primary Home Cooking Setup
        </span>
        <div
          role="group"
          aria-label="Primary Home Cooking Setup"
          className="lg-glass-dock grid grid-cols-3 gap-1 p-1 rounded-2xl"
        >
          {INDOOR_COOKING_FUEL_OPTIONS.map((opt) => {
            const active = assessment.cookingFuel === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateAssessment((prev) => ({ ...prev, cookingFuel: opt.value }))}
                className={`lg-segment relative px-2 min-h-[38px] rounded-xl text-[11px] font-medium text-center ${
                  active ? "text-[#a9f5d0] font-semibold" : ""
                }`}
              >
                {active && (
                  <MotionTabPill
                    layoutId="cooking-fuel-pill"
                    variant="mint"
                    className="rounded-xl"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggle Switches */}
      <div className="space-y-2.5 pt-1">
        <ToggleSwitchRow
          label="I already run a HEPA air purifier here"
          checked={assessment.hasAirPurifier}
          activeTrackClass="bg-accent/85"
          onToggle={() =>
            onUpdateAssessment((prev) => ({ ...prev, hasAirPurifier: !prev.hasAirPurifier }))
          }
        />
        <ToggleSwitchRow
          label="Incense sticks or mosquito coils used indoors"
          checked={assessment.indoorSmokeSources}
          activeTrackClass="bg-aeris-warning/85"
          onToggle={() =>
            onUpdateAssessment((prev) => ({
              ...prev,
              indoorSmokeSources: !prev.indoorSmokeSources,
            }))
          }
        />
      </div>
    </section>
  );
}

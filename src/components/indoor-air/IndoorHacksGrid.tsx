"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { MotionTabPill } from "@/components/ui/MotionPrimitives";
import { HACK_FILTER_CATEGORIES, INDOOR_AIR_COPY } from "@/config/indoor-air";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { IndoorHackItem } from "@/types/environment";

interface IndoorHacksGridProps {
  locationName: string;
  hackFilter: "All" | IndoorHackItem["category"];
  tailoredHacks: IndoorHackItem[];
  checkedHacks: string[];
  onFilterChange: (cat: "All" | IndoorHackItem["category"]) => void;
  onToggleHack: (id: string) => void;
}

/** Category-filtered grid of zero-cost and DIY smog-mitigation hacks with household completion tracking. */
export function IndoorHacksGrid({
  locationName,
  hackFilter,
  tailoredHacks,
  checkedHacks,
  onFilterChange,
  onToggleHack,
}: IndoorHacksGridProps) {
  return (
    <section aria-label="Indoor air quality hacks" className="space-y-4 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">{INDOOR_AIR_COPY.hacksKicker}</span>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Practical{" "}
            <span className="font-serif italic font-normal text-accent">
              indoor air quality hacks
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Free &amp; DIY methods to block winter smog infiltration in {locationName}, paired with
            the direct impact each step delivers for your home.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter indoor air hacks"
          className="lg-glass-dock inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full self-start sm:self-auto"
        >
          {HACK_FILTER_CATEGORIES.map((cat) => {
            const active = hackFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(cat)}
                className={`lg-segment relative px-3 min-h-[34px] rounded-full text-[11px] font-medium whitespace-nowrap ${
                  active ? "text-[#a9f5d0] font-semibold" : ""
                }`}
              >
                {active && (
                  <MotionTabPill
                    layoutId="iaq-hack-filter-pill"
                    variant="mint"
                    className="rounded-full"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tailoredHacks.map((hack) => {
          const done = checkedHacks.includes(hack.id);
          return (
            <div
              key={hack.id}
              className={`atmosphere-card atmosphere-interactive rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 transition-opacity ${
                done ? "opacity-80" : "opacity-100"
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-accent/12 text-accent border border-accent/25">
                    {hack.costLabel}
                  </span>
                  {hack.smogPriority && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.05] text-foreground-secondary border border-white/[0.08]">
                      Winter Smog Hack
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-foreground leading-snug">
                  {hack.title}
                </h3>

                <p className="text-xs text-foreground-secondary leading-relaxed">{hack.howTo}</p>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl p-3 bg-accent/[0.07] border border-accent/20 text-xs text-foreground-secondary leading-relaxed">
                  <span className="font-semibold text-accent block mb-0.5">Direct impact</span>
                  {hack.directImpact}
                </div>

                <button
                  type="button"
                  {...liquidPointerProps}
                  aria-pressed={done}
                  onClick={() => onToggleHack(hack.id)}
                  className={`lg-btn w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-full text-xs font-medium ${
                    done ? "lg-btn-prominent font-semibold" : "lg-btn-glass"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{done ? "Active in our home" : "Mark hack ready"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

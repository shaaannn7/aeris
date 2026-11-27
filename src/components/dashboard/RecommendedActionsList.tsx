"use client";

import React from "react";
import { CheckCircle2, ChevronRight, Wind, ShieldAlert, Sparkles } from "lucide-react";
import Link from "next/link";
import { EnvironmentalSnapshot } from "@/types/environment";

interface RecommendedActionsListProps {
  snapshot: EnvironmentalSnapshot;
}

export function RecommendedActionsList({ snapshot }: RecommendedActionsListProps) {
  const aqi = snapshot.aqi;
  const isElevated = aqi > 120;

  const actions = isElevated
    ? [
        {
          id: "act-1",
          title: "Wear N95/FFP2 Respirator in Transit",
          rationale: `Outdoor PM2.5 is currently ${snapshot.pollutants.pm2_5.value ?? 45} µg/m³. Standard cloth masks filter under 30% of fine sub-micron particles.`,
          category: "Health Shield",
          link: "/dashboard/daily-plan",
        },
        {
          id: "act-2",
          title: "Run Kitchen Exhaust During Meal Prep",
          rationale: "Unventilated gas and oil cooking doubles indoor ultrafine particle spikes within 15 minutes.",
          category: "Indoor Health",
          link: "/dashboard/indoor-air",
        },
        {
          id: "act-3",
          title: "Postpone Outdoor Running to Afternoon Window",
          rationale: "Current morning ground inversion traps vehicular nitrogen dioxide and exhaust at street height.",
          category: "Activity Planning",
          link: "/dashboard/daily-plan",
        },
        {
          id: "act-4",
          title: "Opt for Rail / Metro over Open Two-Wheelers",
          rationale: "Commuting in enclosed rail transit lowers toxic particulate intake by an estimated 65%.",
          category: "Sustainable Commute",
          link: "/dashboard/sustainable-living",
        },
      ]
    : [
        {
          id: "act-1",
          title: "Open Opposite Windows for Cross-Ventilation",
          rationale: "Surrounding air is clean (AQI " + aqi + "). Safe window flush reduces accumulated indoor CO2.",
          category: "Ventilation",
          link: "/dashboard/indoor-air",
        },
        {
          id: "act-2",
          title: "Great Time for Outdoor Aerobic Exercise",
          rationale: "Dispersion conditions and low particle loading support full aerobic respiration.",
          category: "Outdoor Activity",
          link: "/dashboard/daily-plan",
        },
        {
          id: "act-3",
          title: "Cycle or Walk for Short Errands (< 4 km)",
          rationale: "Active mobility saves 0.065 kg CO₂e/km and prevents cold-engine urban emissions.",
          category: "Low-Emission Living",
          link: "/dashboard/sustainable-living",
        },
      ];

  return (
    <div className="rounded-2xl glass-panel p-6 border border-white/10">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Priority Protections & Actions</h3>
          <p className="text-xs text-foreground-secondary mt-0.5">
            Contextual actions calibrated to current air data
          </p>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/5 text-foreground-muted">
          {actions.length} Recommended
        </span>
      </div>

      <div className="space-y-3">
        {actions.map((act) => (
          <Link
            key={act.id}
            href={act.link}
            className="block p-3.5 rounded-xl bg-surface-subtle hover:bg-surface-elevated border border-white/5 hover:border-accent/30 transition-all group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent/15 text-accent font-medium">
                    {act.category}
                  </span>
                  <h4 className="text-xs font-semibold text-foreground group-hover:text-accent transition-colors">
                    {act.title}
                  </h4>
                </div>
                <p className="text-xs text-foreground-secondary leading-relaxed">
                  {act.rationale}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-foreground-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

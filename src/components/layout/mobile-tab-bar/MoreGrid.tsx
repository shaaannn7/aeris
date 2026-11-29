"use client";

import React from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { MOBILE_DOCK_COPY, MORE_GRID_ITEMS } from "@/config/mobile-navigation";
import { getLocaleStrings } from "@/lib/i18n/strings";

interface MoreGridProps {
  pathname: string;
  totalSavedKgCO2e: number;
  t: ReturnType<typeof getLocaleStrings>;
  onClose: () => void;
  onNavigateItem: () => void;
}

/** Expanded mobile More sheet displaying the 2x2 navigation grid for Air Quality, Indoor Care, Clean Habits, and Impact. */
export function MoreGrid({
  pathname,
  totalSavedKgCO2e,
  t,
  onClose,
  onNavigateItem,
}: MoreGridProps) {
  return (
    <div className="px-4 pb-4 pt-1 space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="mobile-more-card-title" className="text-sm font-semibold text-foreground">
          {MOBILE_DOCK_COPY.moreSectionsTitle}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close more sections"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-foreground-secondary hover:text-foreground"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {MORE_GRID_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigateItem}
              className="min-h-[68px] p-3 rounded-2xl border border-white/[0.1] bg-[#161e24] text-foreground flex flex-col justify-between gap-2 transition-none focus:outline-none focus:bg-[#161e24] focus:border-white/[0.1] focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-accent/60 focus-visible:bg-accent/15"
            >
              <Icon className="w-4 h-4 text-foreground-secondary" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold">{t.nav[item.key]}</div>
                <div className="text-[11px] text-foreground-muted">
                  {item.key === "impact" ? `${totalSavedKgCO2e} kg CO₂e saved` : item.hint}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

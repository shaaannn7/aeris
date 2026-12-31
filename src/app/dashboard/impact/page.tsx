"use client";

import React from "react";
import Link from "next/link";
import { Leaf, Sparkles, Trees, Trash2, ArrowRight, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAerisStore } from "@/lib/store/aeris-store";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { AERIS_DURATION, AERIS_EASE, AERIS_SPRINGS } from "@/lib/ui/motion-tokens";

export default function ImpactPage() {
  const { location, completedImpactActions, totalSavedKgCO2e, removeImpactAction, showToast } =
    useAerisStore();
  const [communityScale, setCommunityScale] = React.useState<1 | 10 | 50>(1);

  const treeDaysEquivalent = Math.max(0, Math.round(totalSavedKgCO2e / 0.06));

  const categoryTotals = completedImpactActions.reduce(
    (acc, item) => {
      acc[item.category] = Math.round((acc[item.category] + item.savedKgCO2e) * 100) / 100;
      return acc;
    },
    { Transportation: 0, Energy: 0, Household: 0 } as Record<
      "Transportation" | "Energy" | "Household",
      number
    >
  );

  const handleRemove = (id: string, title: string) => {
    removeImpactAction(id);
    showToast(`Removed "${title}" from your log`, { tone: "info" });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">Personal Carbon Ledger</span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Your{" "}
            <span className="font-serif italic font-normal text-accent">clean air footprint</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Every small habit logged adds up to measurable emissions avoided over time.
          </p>
        </div>

        <Link
          href="/dashboard/sustainable-living"
          {...liquidPointerProps}
          className="lg-btn lg-btn-prominent inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full text-xs font-semibold self-start sm:self-auto"
        >
          <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Log New Habit</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Three Warm Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="atmosphere-card rounded-3xl p-6 space-y-2 relative overflow-hidden">
          <div className="flex items-center gap-2 text-xs font-medium text-accent">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Total CO₂e Saved</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-semibold text-foreground tabular-nums">
              {totalSavedKgCO2e.toFixed(2)}
            </span>
            <span className="text-sm text-foreground-muted">kg CO₂e</span>
          </div>
          <p className="text-xs text-foreground-secondary">
            Verified against Indian emission factors
          </p>
        </div>

        <div className="atmosphere-card rounded-3xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-accent">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Completed Habits</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-semibold text-foreground tabular-nums">
              {completedImpactActions.length}
            </span>
            <span className="text-sm text-foreground-muted">logged swaps</span>
          </div>
          <p className="text-xs text-foreground-secondary">
            Across transit, home energy &amp; waste
          </p>
        </div>

        <div className="atmosphere-card rounded-3xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-accent">
            <Trees className="w-4 h-4" aria-hidden="true" />
            <span>Nature Equivalent</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-semibold text-foreground tabular-nums">
              {treeDaysEquivalent}
            </span>
            <span className="text-sm text-foreground-muted">tree-days</span>
          </div>
          <p className="text-xs text-foreground-secondary">
            Mature urban tree absorption (~0.06 kg/day)
          </p>
        </div>
      </div>

      {/* Neighborhood & Family Multiplier Explaining Community Choice Impact */}
      <section
        aria-label="Community clean air ripple effect"
        className="atmosphere-card rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
              Direct Impact of Shared Choices
            </span>
            <h2 className="text-base font-semibold text-foreground">
              Community Ripple in {location.name}
            </h2>
            <p className="text-xs text-foreground-secondary">
              See how your logged habits multiply when neighbors and local families adopt them
              together.
            </p>
          </div>

          <div
            role="group"
            aria-label="Preview community participation scale"
            className="lg-glass-dock inline-flex items-center gap-1 p-1 rounded-full self-start sm:self-auto"
          >
            {(
              [
                { scale: 1, label: "My Home (1×)" },
                { scale: 10, label: "10 Families" },
                { scale: 50, label: "50 Homes" },
              ] as const
            ).map((opt) => {
              const active = communityScale === opt.scale;
              return (
                <button
                  key={opt.scale}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCommunityScale(opt.scale)}
                  className={`lg-segment relative px-3 min-h-[34px] rounded-full text-[11px] font-medium whitespace-nowrap ${
                    active ? "text-[#a9f5d0] font-semibold" : ""
                  }`}
                >
                  {active && (
                    <span
                      className="lg-segment-active-mint absolute inset-0 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="atmosphere-well rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-foreground-muted block">
              Combined Emissions Avoided
            </span>
            <span className="text-xl font-semibold text-accent tabular-nums">
              {(totalSavedKgCO2e * communityScale).toFixed(1)} kg CO₂e
            </span>
          </div>
          <div className="atmosphere-well rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-foreground-muted block">
              Tree Absorption Equivalent
            </span>
            <span className="text-xl font-semibold text-foreground tabular-nums">
              {(treeDaysEquivalent * communityScale).toLocaleString()} tree-days
            </span>
          </div>
          <div className="atmosphere-well rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-foreground-muted block">Local Smog Swaps</span>
            <span className="text-xl font-semibold text-foreground tabular-nums">
              {(completedImpactActions.length * communityScale).toLocaleString()} shared habits
            </span>
          </div>
        </div>
      </section>

      {/* Next Clean Air Milestone */}
      {(() => {
        const milestone = [5, 10, 25, 50, 100, 250].find((t) => totalSavedKgCO2e < t) ?? 500;
        const milestoneRatio = Math.min(1, Math.max(0.03, totalSavedKgCO2e / milestone));
        const remainingKg = Math.max(0, milestone - totalSavedKgCO2e).toFixed(1);
        const pct = Math.min(100, Math.round((totalSavedKgCO2e / milestone) * 100));
        return (
          <section
            aria-label="Next clean air milestone"
            className="atmosphere-card rounded-3xl p-5 sm:p-6 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Next Milestone Goal
                </span>
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  {milestone} kg CO₂e Clean-Air Target
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs tabular-nums">
                <span className="px-2.5 py-1 rounded-full bg-accent/15 border border-accent/25 text-accent font-semibold">
                  {pct}% reached
                </span>
                <span className="text-foreground-secondary">{remainingKg} kg to go</span>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-white/[0.06] overflow-hidden p-0.5 border border-white/[0.06]">
              <motion.div
                initial={{ transform: "scaleX(0)" }}
                animate={{ transform: `scaleX(${milestoneRatio})` }}
                transition={{ duration: AERIS_DURATION.editorial, ease: AERIS_EASE.smooth }}
                style={{ transformOrigin: "left" }}
                className="h-full w-full rounded-full bg-gradient-to-r from-accent to-aeris-sky"
              />
            </div>
          </section>
        );
      })()}

      {/* Category Progress Summary */}
      <section
        aria-label="Savings by lifestyle area"
        className="atmosphere-card rounded-3xl p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-foreground">Where Your Impact Comes From</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(["Transportation", "Energy", "Household"] as const).map((cat, idx) => {
            const val = categoryTotals[cat];
            const ratio = totalSavedKgCO2e > 0 ? val / totalSavedKgCO2e : 0;
            const pct = Math.round(ratio * 100);
            const scale = val > 0 ? Math.max(0.06, ratio) : 0;
            return (
              <div key={cat} className="atmosphere-well rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{cat}</span>
                  <span className="text-accent font-semibold tabular-nums">
                    {val.toFixed(2)} kg ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <motion.div
                    initial={{ transform: "scaleX(0)" }}
                    animate={{ transform: `scaleX(${scale})` }}
                    transition={{
                      duration: AERIS_DURATION.editorial,
                      delay: idx * 0.08,
                      ease: AERIS_EASE.smooth,
                    }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full rounded-full bg-accent"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Logged Entries Feed */}
      <section aria-label="Activity history" className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">Recent Activity Log</h2>

        {completedImpactActions.length === 0 ? (
          <div className="atmosphere-card rounded-3xl p-10 text-center space-y-3">
            <Leaf className="w-8 h-8 text-accent mx-auto" aria-hidden="true" />
            <h3 className="text-base font-semibold text-foreground">No habits logged yet</h3>
            <p className="text-xs text-foreground-secondary max-w-sm mx-auto">
              Visit Clean Habits to record a metro trip, AC setting adjustment, or home compost
              batch.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence mode="popLayout">
              {completedImpactActions.map((entry) => (
                <motion.div
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, transform: "translateY(8px) scale(0.985)" }}
                  animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
                  exit={{ opacity: 0, transform: "scale(0.95)" }}
                  transition={AERIS_SPRINGS.snappy}
                  className="atmosphere-card rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-accent/12 text-accent border border-accent/25 font-medium">
                        {entry.category}
                      </span>
                      <span className="text-foreground-muted tabular-nums">
                        {new Date(entry.completedAt).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground">{entry.title}</h3>
                    <p className="text-xs text-foreground-secondary tabular-nums">
                      {entry.quantity} {entry.unit}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <span className="text-base font-semibold text-accent tabular-nums">
                      +{entry.savedKgCO2e.toFixed(2)} kg CO₂e
                    </span>
                    <button
                      type="button"
                      {...liquidPointerProps}
                      onClick={() => handleRemove(entry.id, entry.title)}
                      aria-label={`Remove logged action: ${entry.title}`}
                      className="lg-btn lg-btn-icon w-10 h-10 rounded-full flex items-center justify-center text-foreground-muted hover:text-aeris-danger"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}

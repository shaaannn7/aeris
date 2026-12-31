"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Leaf, Search, CheckCircle2, ArrowRight, Plus, Minus } from "lucide-react";
import { SUSTAINABLE_ACTIONS } from "@/services/impact/emission-factors";
import { useAerisStore } from "@/lib/store/aeris-store";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { MotionTabPill, RevealCard } from "@/components/ui/MotionPrimitives";

type CategoryFilter = "All" | "Transportation" | "Energy" | "Household";

export default function SustainableLivingPage() {
  const {
    location,
    snapshot,
    user,
    totalSavedKgCO2e,
    logImpactAction,
    removeImpactAction,
    showToast,
  } = useAerisStore();
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    SUSTAINABLE_ACTIONS.forEach((a) => {
      initial[a.id] = a.defaultQuantity;
    });
    return initial;
  });

  const isSmogAlert = (snapshot?.aqi ?? 0) > 100;

  const isTailoredMatch = (action: (typeof SUSTAINABLE_ACTIONS)[number]) => {
    const commuteMatch = action.tailoredForCommutes?.includes(user.commuteType) ?? false;
    const focusMatch =
      user.householdFocus && action.tailoredForFocus
        ? action.tailoredForFocus.includes(user.householdFocus)
        : false;
    const smogMatch = isSmogAlert && Boolean(action.winterSmogRelevant);
    return commuteMatch || focusMatch || smogMatch;
  };

  const filtered = SUSTAINABLE_ACTIONS.filter((a) => {
    const matchesCat = category === "All" || a.category === category;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      (a.directAirImpact?.toLowerCase().includes(q) ?? false);
    return matchesCat && matchesSearch;
  }).sort((a, b) => Number(isTailoredMatch(b)) - Number(isTailoredMatch(a)));

  const handleLog = (action: (typeof SUSTAINABLE_ACTIONS)[number]) => {
    const qty = Math.max(1, quantities[action.id] || action.defaultQuantity);
    const savedKg = Math.round(action.emissionFactorKgCO2e * qty * 100) / 100;
    const entryId = logImpactAction({
      actionId: action.id,
      title: action.title,
      category: action.category,
      quantity: qty,
      unit: action.quantityUnit,
      savedKgCO2e: savedKg,
    });
    showToast(`Saved ${savedKg.toFixed(2)} kg CO₂e — nice work!`, {
      tone: "success",
      actionLabel: "Undo",
      onAction: () => removeImpactAction(entryId),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">Clean Everyday Habits</span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Small choices.{" "}
            <span className="font-serif italic font-normal text-accent">Real impact.</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Pick an everyday swap below, adjust how much you did, and add it to your carbon ledger.
          </p>
        </div>

        <Link
          href="/dashboard/impact"
          {...liquidPointerProps}
          className="lg-btn lg-btn-glass inline-flex items-center gap-2 px-4 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-semibold text-accent self-start sm:self-auto"
        >
          <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="tabular-nums">{totalSavedKgCO2e.toFixed(2)} kg CO₂e saved</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Category Filter + Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter habits by category"
          className="lg-glass-dock grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-2xl sm:rounded-full self-stretch sm:self-start"
        >
          {(["All", "Transportation", "Energy", "Household"] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`lg-segment relative px-3.5 min-h-[38px] sm:min-h-[34px] rounded-xl sm:rounded-full text-xs font-medium ${
                  active ? "text-[#a9f5d0] font-semibold" : ""
                }`}
              >
                {active && (
                  <MotionTabPill
                    layoutId="habit-cat-pill"
                    variant="mint"
                    className="rounded-xl sm:rounded-full"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="habit-search" className="sr-only">
            Search clean habits
          </label>
          <Search
            className="w-3.5 h-3.5 text-foreground-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="habit-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search habits..."
            className="glass-input w-full pl-9 pr-4 py-2 text-xs text-foreground placeholder:text-foreground-muted"
          />
        </div>
      </div>

      {/* Habit Catalog Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((action, idx) => {
          const qty = quantities[action.id] ?? action.defaultQuantity;
          const previewSavings = (action.emissionFactorKgCO2e * qty).toFixed(2);
          const tailored = isTailoredMatch(action);
          return (
            <RevealCard key={action.id} delay={Math.min(idx * 0.05, 0.2)}>
              <div className="atmosphere-card atmosphere-interactive rounded-3xl p-6 flex flex-col justify-between gap-5 h-full">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-accent/12 text-accent border border-accent/25">
                        {action.category}
                      </span>
                      {tailored && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-aeris-sky/15 text-aeris-sky border border-aeris-sky/30">
                          Tailored for {location.name}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-foreground-muted">
                      {action.difficulty} • {action.timeRequirement}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">
                      {action.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-foreground-secondary mt-1 leading-relaxed">
                      {action.description}
                    </p>
                  </div>

                  <div className="atmosphere-well rounded-2xl p-3.5 space-y-2.5 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <span className="text-foreground-muted block text-[11px]">Clean Swap</span>
                        <span className="text-accent font-medium">{action.alternative}</span>
                      </div>
                      <div>
                        <span className="text-foreground-muted block text-[11px]">Instead of</span>
                        <span className="text-foreground-secondary">{action.baseline}</span>
                      </div>
                    </div>
                    {action.directAirImpact && (
                      <div className="pt-2 border-t border-white/[0.06] space-y-0.5">
                        <span className="text-accent font-semibold text-[11px] block">
                          Direct Impact of This Choice
                        </span>
                        <p className="text-[11px] text-foreground-secondary leading-relaxed">
                          {action.directAirImpact}{" "}
                          {action.familyBenefit ? `• ${action.familyBenefit}` : ""}
                        </p>
                      </div>
                    )}
                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                      <span className="text-foreground-muted">If done 3× a week</span>
                      <span className="font-semibold text-accent tabular-nums">
                        +{(action.emissionFactorKgCO2e * qty * 12).toFixed(1)} kg CO₂e / month
                      </span>
                    </div>
                  </div>
                </div>

                {/* Interactive Stepper + Log Habit Button */}
                <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      {...liquidPointerProps}
                      aria-label={`Decrease quantity for ${action.title}`}
                      onClick={() =>
                        setQuantities((prev) => ({ ...prev, [action.id]: Math.max(1, qty - 1) }))
                      }
                      className="lg-btn lg-btn-icon w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-foreground"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <label htmlFor={`qty-${action.id}`} className="sr-only">
                      Quantity in {action.quantityUnit}
                    </label>
                    <input
                      id={`qty-${action.id}`}
                      type="number"
                      min={1}
                      max={999}
                      value={qty}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [action.id]: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="glass-input w-16 min-h-[38px] py-1.5 text-center text-xs font-semibold text-foreground tabular-nums"
                    />
                    <button
                      type="button"
                      {...liquidPointerProps}
                      aria-label={`Increase quantity for ${action.title}`}
                      onClick={() =>
                        setQuantities((prev) => ({ ...prev, [action.id]: Math.min(999, qty + 1) }))
                      }
                      className="lg-btn lg-btn-icon w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-foreground"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-xs text-foreground-muted">{action.quantityUnit}</span>
                  </div>

                  <button
                    type="button"
                    {...liquidPointerProps}
                    onClick={() => handleLog(action)}
                    className="lg-btn lg-btn-prominent inline-flex items-center justify-center gap-2 px-5 min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-semibold w-full sm:w-auto"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="tabular-nums">Log (+{previewSavings} kg)</span>
                  </button>
                </div>
              </div>
            </RevealCard>
          );
        })}
      </div>
    </div>
  );
}

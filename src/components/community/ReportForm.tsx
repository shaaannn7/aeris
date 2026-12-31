"use client";

import React from "react";
import { Send, Upload } from "lucide-react";
import { BURN_CATEGORY_OPTIONS, COMMUNITY_COPY } from "@/config/community";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { CommunityReport } from "@/types/environment";

interface ReportFormProps {
  burnCategory: CommunityReport["category"];
  burnLocation: string;
  burnDesc: string;
  photoDataUrl?: string;
  isSubmittingBurn: boolean;
  onCategoryChange: (category: CommunityReport["category"]) => void;
  onLocationChange: (value: string) => void;
  onDescChange: (value: string) => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/** Form for submitting local leaf or garbage burning hotspot reports to the active society hub. */
export function ReportForm({
  burnCategory,
  burnLocation,
  burnDesc,
  photoDataUrl,
  isSubmittingBurn,
  onCategoryChange,
  onLocationChange,
  onDescChange,
  onPhotoUpload,
  onSubmit,
}: ReportFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="lg:col-span-5 atmosphere-card rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-foreground">
          {COMMUNITY_COPY.reportFormTitle}
        </h2>
        <p className="text-xs text-foreground-secondary">{COMMUNITY_COPY.reportFormSubtitle}</p>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-medium text-foreground-secondary block">Smoke Type</span>
        <div className="grid grid-cols-3 gap-2">
          {BURN_CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`min-h-[44px] px-2 rounded-xl text-xs font-medium border ${
                burnCategory === cat
                  ? "bg-accent/15 text-accent border-accent/40 font-semibold"
                  : "bg-white/[0.03] text-foreground-secondary border-white/[0.08]"
              }`}
            >
              {cat.replace(" Burning", "")}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="burn-loc" className="text-xs font-medium text-foreground-secondary block">
          Exact Lane / Gate / Park Spot
        </label>
        <input
          id="burn-loc"
          type="text"
          value={burnLocation}
          onChange={(e) => onLocationChange(e.target.value)}
          placeholder="e.g. Behind Gate 2 Guardroom"
          className="w-full min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="burn-desc" className="text-xs font-medium text-foreground-secondary block">
          Brief Note for RWA Security / MCD
        </label>
        <textarea
          id="burn-desc"
          rows={3}
          value={burnDesc}
          onChange={(e) => onDescChange(e.target.value)}
          placeholder="e.g. Sweeper lit dry leaf heap; dense smoke drifting into B-block bedrooms."
          className="w-full rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="burn-photo"
          className="inline-flex items-center gap-2 px-3.5 min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] text-xs font-medium text-foreground-secondary hover:text-foreground cursor-pointer"
        >
          <Upload className="w-4 h-4 text-accent" aria-hidden="true" />
          <span>
            {photoDataUrl ? "Photo attached ✓ (change)" : "Attach optional photo (<300 KB)"}
          </span>
          <input
            id="burn-photo"
            type="file"
            accept="image/*"
            onChange={onPhotoUpload}
            className="sr-only"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isSubmittingBurn}
        {...liquidPointerProps}
        className="w-full lg-btn lg-btn-prominent min-h-[46px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
        <span>{isSubmittingBurn ? "Submitting..." : "Submit Society Report"}</span>
      </button>
    </form>
  );
}

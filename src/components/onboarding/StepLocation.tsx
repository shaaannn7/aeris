"use client";

import React from "react";
import { LocateFixed, MapPin, Search } from "lucide-react";
import { INDIAN_CITY_PRESETS } from "@/lib/store/aeris-store";
import { AREA_TYPE_OPTIONS } from "@/config/onboarding";
import { AreaType, LocationInfo } from "@/types/environment";

interface StepLocationProps {
  cityQuery: string;
  geoResults: LocationInfo[];
  isLocating: boolean;
  selectedLoc: LocationInfo;
  areaType: AreaType;
  onCityQueryChange: (val: string) => void;
  onAutoDetectLocation: () => void;
  onSearchCity: () => void;
  onSelectLocation: (loc: LocationInfo) => void;
  onSelectAreaType: (area: AreaType) => void;
}

/** Onboarding Step 1: city selection (auto-detect, Open-Meteo search, or presets) and immediate neighbourhood type. */
export function StepLocation({
  cityQuery,
  geoResults,
  isLocating,
  selectedLoc,
  areaType,
  onCityQueryChange,
  onAutoDetectLocation,
  onSearchCity,
  onSelectLocation,
  onSelectAreaType,
}: StepLocationProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold text-foreground">1. Where do you live?</h2>
        <button
          type="button"
          onClick={onAutoDetectLocation}
          disabled={isLocating}
          className="lg-btn lg-btn-glass inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-full text-xs font-semibold text-accent"
        >
          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isLocating ? "Detecting..." : "Auto-detect city"}</span>
        </button>
      </div>

      {/* Manual search */}
      <div className="flex gap-2">
        <label htmlFor="city-search" className="sr-only">
          Search city name
        </label>
        <input
          id="city-search"
          type="text"
          value={cityQuery}
          onChange={(e) => onCityQueryChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSearchCity()}
          placeholder="Search any Indian city (e.g. Gurugram, Lucknow)..."
          className="flex-1 min-h-[44px] rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          type="button"
          onClick={onSearchCity}
          aria-label="Search city"
          className="min-h-[44px] px-4 rounded-2xl bg-white/[0.06] border border-white/[0.1] text-foreground hover:text-accent"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {geoResults.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {geoResults.map((g, i) => (
            <button
              key={`${g.name}-${i}`}
              type="button"
              onClick={() => onSelectLocation(g)}
              className={`min-h-[44px] px-3.5 rounded-2xl border text-left text-xs flex items-center justify-between ${
                selectedLoc.name === g.name
                  ? "bg-accent/15 border-accent text-foreground font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              <span>
                {g.name}
                {g.region ? `, ${g.region}` : ""}
              </span>
              <MapPin className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {/* Quick Indian presets */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Selected: <strong className="text-accent">{selectedLoc.name}</strong> — or tap a city
        </span>
        <div className="flex flex-wrap gap-2">
          {INDIAN_CITY_PRESETS.slice(0, 6).map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => onSelectLocation(c)}
              className={`px-3.5 min-h-[44px] rounded-full text-xs font-medium border ${
                selectedLoc.name === c.name
                  ? "bg-accent/15 border-accent/40 text-accent font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Area Type */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-foreground-secondary block">
          Immediate Neighbourhood Type
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {AREA_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectAreaType(opt.id)}
              className={`min-h-[44px] px-3 rounded-2xl text-xs font-medium border ${
                areaType === opt.id
                  ? "bg-accent/15 border-accent/45 text-accent font-semibold"
                  : "bg-white/[0.03] border-white/[0.08] text-foreground-secondary"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

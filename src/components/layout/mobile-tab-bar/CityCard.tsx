"use client";

import React from "react";
import { Check, Compass, MapPin, Search, X } from "lucide-react";
import { INDIAN_CITY_PRESETS } from "@/lib/store/aeris-store";
import { MOBILE_DOCK_COPY } from "@/config/mobile-navigation";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { getVentilationAdvice } from "@/services/environment/cpcb-aqi";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { AQIStandard, EnvironmentalSnapshot, LocationInfo } from "@/types/environment";

type AQIDetailInfo = ReturnType<typeof getAQIDetail>;
type BestWindowResult = ReturnType<typeof getBestWindow>;

interface CityCardProps {
  location: LocationInfo;
  snapshot: EnvironmentalSnapshot | null;
  stdName: string;
  roundedAqi: number | null;
  aqiDetail: AQIDetailInfo | null;
  aqiStandard: AQIStandard;
  bestWindow: BestWindowResult | null;
  ventAdvice: ReturnType<typeof getVentilationAdvice>;
  t: ReturnType<typeof getLocaleStrings>;
  onClose: () => void;
  onSetAqiStandard: (std: AQIStandard) => void;
  onSelectCity: (city: LocationInfo) => void;
  onOpenCitySearch: () => void;
}

/** Expanded mobile City & AQI sheet with CPCB/US/EU switcher, outdoor window summary, and preset selector. */
export function CityCard({
  location,
  snapshot,
  stdName,
  roundedAqi,
  aqiDetail,
  aqiStandard,
  bestWindow,
  ventAdvice,
  t,
  onClose,
  onSetAqiStandard,
  onSelectCity,
  onOpenCitySearch,
}: CityCardProps) {
  return (
    <div className="px-4 pb-4 pt-1 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
          <h2
            id="mobile-city-card-title"
            className="text-sm font-semibold text-foreground truncate"
          >
            {location.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close city card"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-foreground-secondary hover:text-foreground shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Current AQI + Band Colour & Label */}
      <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-medium text-foreground-secondary">{stdName}</div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className="text-3xl font-bold tabular-nums leading-none"
                style={{ color: aqiDetail?.colorHex || "#f4f7f5" }}
              >
                {roundedAqi !== null ? roundedAqi : "—"}
              </span>
              {aqiDetail && (
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                  style={{
                    color: aqiDetail.colorHex,
                    backgroundColor: aqiDetail.bgHex,
                    borderColor: `${aqiDetail.colorHex}55`,
                  }}
                >
                  {aqiDetail.label}
                </span>
              )}
            </div>
          </div>

          {snapshot && (
            <div className="text-right text-[11px] text-foreground-secondary shrink-0">
              <div className="font-medium text-foreground">
                {Math.round(snapshot.weather.temperatureC)}°C •{" "}
                {snapshot.weather.conditionDescription}
              </div>
              <div className="text-foreground-muted">
                PM2.5 {snapshot.pollutants.pm2_5.value ?? "—"} µg/m³
              </div>
            </div>
          )}
        </div>

        {/* Best Outdoor Window (Canonical Selector) */}
        {bestWindow && (
          <div className="pt-2 border-t border-white/[0.07] flex items-start justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-accent font-medium shrink-0">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.bestOutdoorWindow}</span>
            </div>
            <span className="font-semibold text-foreground tabular-nums text-right">
              {bestWindow.suggestedWindow}
            </span>
          </div>
        )}
        {snapshot && (
          <p className="text-[11px] text-foreground-secondary leading-snug">
            {ventAdvice.shortAdvice}
          </p>
        )}
      </div>

      {/* CPCB / US / EU Toggle */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-medium text-foreground-secondary block">
          {MOBILE_DOCK_COPY.aqiStandardHeading}
        </span>
        <div
          role="group"
          aria-label="Mobile AQI reporting standard"
          className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]"
        >
          {(["CPCB", "US", "EU"] as AQIStandard[]).map((std) => (
            <button
              key={std}
              type="button"
              aria-pressed={aqiStandard === std}
              onClick={() => onSetAqiStandard(std)}
              className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                aqiStandard === std
                  ? "bg-accent text-[#06130C]"
                  : "text-foreground-secondary hover:text-foreground hover:bg-white/[0.05]"
              }`}
            >
              {std === "CPCB" ? "CPCB (India)" : std}
            </button>
          ))}
        </div>
      </div>

      {/* City Switcher */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-foreground-secondary">
            {MOBILE_DOCK_COPY.switchCityHeading}
          </span>
          <button
            type="button"
            onClick={onOpenCitySearch}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline min-h-[44px] px-2"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{MOBILE_DOCK_COPY.searchAllLabel}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {INDIAN_CITY_PRESETS.map((city) => {
            const isSelected = location.name.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectCity(city)}
                className={`min-h-[44px] px-3 rounded-xl text-left text-xs font-medium flex items-center justify-between border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isSelected
                    ? "bg-accent/18 border-accent/45 text-[#b6f8d7] font-semibold"
                    : "bg-[#171f26] border-white/[0.1] !text-[#b8c4bf]"
                }`}
              >
                <span className="truncate">{city.name}</span>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

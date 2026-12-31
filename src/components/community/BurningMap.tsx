"use client";

import React from "react";
import Image from "next/image";
import { AlertTriangle, Flame, Flag, MapPin } from "lucide-react";
import { COMMUNITY_COPY, CommunityReportItem } from "@/config/community";

interface BurningMapProps {
  societyName: string;
  activeCode: string;
  reports: CommunityReportItem[];
  pinCoords: { x: number; y: number };
  onPinMove: (coords: { x: number; y: number }) => void;
  onFlagAbuse: (reportId: string) => void;
}

/** Interactive RWA sector smoke-hotspot map with pin placement and flagged incident list. */
export function BurningMap({
  societyName,
  activeCode,
  reports,
  pinCoords,
  onPinMove,
  onFlagAbuse,
}: BurningMapProps) {
  return (
    <div className="lg:col-span-7 atmosphere-card rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">{COMMUNITY_COPY.mapTitle}</h2>
          <p className="text-xs text-foreground-secondary">{COMMUNITY_COPY.mapSubtitle}</p>
        </div>
        <span className="text-xs text-foreground-muted tabular-nums">
          {reports.length} active report{reports.length === 1 ? "" : "s"}
        </span>
      </div>

      <div
        role="application"
        aria-label="Society sector block map — click or tap to move new report pin"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = Math.max(
            8,
            Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100))
          );
          const y = Math.max(
            8,
            Math.min(92, Math.round(((e.clientY - rect.top) / rect.height) * 100))
          );
          onPinMove({ x, y });
        }}
        className="relative h-56 sm:h-64 w-full rounded-2xl border border-white/[0.1] bg-[#0B1114] overflow-hidden cursor-crosshair select-none"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full opacity-45">
          <defs>
            <pattern id="rwaGrid" width="12.5" height="12.5" patternUnits="userSpaceOnUse">
              <path
                d="M 12.5 0 L 0 0 0 12.5"
                fill="none"
                stroke="rgba(132,228,181,0.18)"
                strokeWidth="0.4"
              />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#rwaGrid)" />
          <path d="M 10 50 L 90 50" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <path d="M 50 8 L 50 92" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <rect
            x="18"
            y="18"
            width="24"
            height="24"
            rx="3"
            fill="rgba(132,228,181,0.08)"
            stroke="rgba(132,228,181,0.25)"
            strokeWidth="0.5"
          />
          <rect
            x="58"
            y="58"
            width="26"
            height="24"
            rx="3"
            fill="rgba(255,255,255,0.04)"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="0.5"
          />
        </svg>

        <div
          style={{ left: `${pinCoords.x}%`, top: `${pinCoords.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-background shadow-lg ring-4 ring-accent/25 text-[10px] font-bold">
            +
          </span>
        </div>

        {reports.map((rep) => (
          <div
            key={rep.id}
            style={{ left: `${rep.lonOffset}%`, top: `${rep.latOffset}%` }}
            title={`${rep.category}: ${rep.areaLabel}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-aeris-danger text-white shadow-lg ring-4 ring-aeris-danger/30">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </div>
        ))}

        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-foreground-secondary bg-background/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/[0.08] pointer-events-none">
          <span>{societyName} Sector Map</span>
          <span className="tabular-nums">
            New pin: {pinCoords.x}%, {pinCoords.y}%
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {reports.length === 0 ? (
          <p className="text-xs text-foreground-secondary py-2">
            No active smoke or burning reports for {activeCode}.
          </p>
        ) : (
          reports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                {rep.photoDataUrl ? (
                  <Image
                    src={rep.photoDataUrl}
                    alt={`Reported ${rep.category} at ${rep.areaLabel}`}
                    width={56}
                    height={56}
                    unoptimized
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-aeris-danger/15 border border-aeris-danger/30 flex items-center justify-center text-aeris-danger shrink-0">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">{rep.areaLabel}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-amber-300/15 text-amber-200 border border-amber-300/25">
                      {rep.category}
                    </span>
                    {rep.isSample && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.06] text-foreground-secondary border border-white/[0.1]">
                        Sample data
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-foreground-secondary leading-snug">
                    {rep.description}
                  </p>
                  <span className="text-[11px] text-foreground-muted flex items-center gap-1">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {rep.reporterName} •{" "}
                    {new Date(rep.reportedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onFlagAbuse(rep.id)}
                aria-label={`Report abuse for ${rep.areaLabel}`}
                className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-xl text-[11px] text-foreground-secondary hover:text-aeris-danger border border-white/[0.08] hover:border-aeris-danger/35 shrink-0"
              >
                <Flag className="w-3 h-3" aria-hidden="true" />
                <span>Report abuse</span>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

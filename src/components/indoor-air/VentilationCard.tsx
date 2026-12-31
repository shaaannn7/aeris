"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Home, Wind } from "lucide-react";
import { motion } from "framer-motion";
import { AERIS_SPRINGS } from "@/lib/ui/motion-tokens";
import { IndoorGuidanceResult, IndoorRoomAssessment } from "@/types/environment";
import { getIndoorRoomState } from "@/services/environment/cpcb-aqi";

interface VentilationCardProps {
  assessment: IndoorRoomAssessment;
  guidance: IndoorGuidanceResult;
  roomState: ReturnType<typeof getIndoorRoomState>;
}

/** Displays recommended 5-ACH CADR airflow, best open-window timing, proportional airflow blueprint, and safety lock banner. */
export function VentilationCard({ assessment, guidance, roomState }: VentilationCardProps) {
  return (
    <section
      aria-label="Purifier sizing and open-window timing"
      className="atmosphere-card rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="atmosphere-well rounded-2xl p-5 space-y-1.5">
          <span className="text-xs text-foreground-muted">Recommended Purifier Airflow</span>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold text-accent tabular-nums">
              {guidance.recommendedCADR}
            </span>
            <span className="text-sm text-foreground-secondary">m³/h CADR</span>
          </div>
          <span className="text-xs text-foreground-muted block tabular-nums">
            Based on {guidance.roomVolumeM3} m³ volume at 5 clean changes/hr
          </span>
        </div>

        <div className="atmosphere-well rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
            <Wind className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>Best Window Timing Today</span>
          </div>
          <div className="text-base sm:text-lg font-semibold text-foreground leading-snug">
            {guidance.optimalVentilationWindow}
          </div>
          <span className="text-xs text-foreground-secondary block">
            {roomState.level === "seal"
              ? "Keep closed + run HEPA / DIY filter"
              : roomState.level === "caution"
                ? "Brief airing in best window only"
                : "Short cross-breeze refresh"}
          </span>
        </div>
      </div>

      {/* Live Proportional Room Airflow Blueprint */}
      <div className="atmosphere-well rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Home className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>
              {assessment.roomType} Footprint ({assessment.roomAreaSqMeters} m² ×{" "}
              {assessment.ceilingHeightMeters.toFixed(1)}m)
            </span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
              roomState.level === "seal"
                ? "bg-aeris-danger/15 text-aeris-danger border-aeris-danger/30"
                : roomState.level === "caution"
                  ? "bg-aeris-warning/15 text-aeris-warning border-aeris-warning/30"
                  : "bg-accent/15 text-accent border-accent/30"
            }`}
          >
            {roomState.badgeText}
          </span>
        </div>

        <div className="relative min-h-[112px] rounded-xl bg-black/25 border border-white/[0.06] flex items-center justify-between gap-3 px-4 py-3 overflow-hidden">
          <div className="flex flex-col items-start gap-0.5 shrink-0">
            <span className="text-[10px] font-medium text-foreground-muted">Windows</span>
            <span
              className={`text-xs font-semibold ${
                roomState.level === "seal"
                  ? "text-aeris-danger"
                  : roomState.level === "caution"
                    ? "text-aeris-warning"
                    : "text-accent"
              }`}
            >
              {roomState.windowStatus}
            </span>
          </div>

          <div className="flex-1 min-w-0 flex items-center justify-center">
            <motion.div
              style={{ maxWidth: "100%" }}
              animate={{
                width: `${Math.min(260, Math.max(96, 84 + assessment.roomAreaSqMeters * 2.2))}px`,
                height: `${Math.min(82, Math.max(52, 40 + assessment.ceilingHeightMeters * 9))}px`,
              }}
              transition={AERIS_SPRINGS.gentle}
              className="relative rounded-xl border border-dashed border-accent/45 bg-accent/[0.04] flex items-center justify-center px-3 overflow-hidden"
            >
              <svg
                viewBox="0 0 96 36"
                className="w-full max-w-[120px] h-9 text-accent/75 overflow-visible"
                aria-hidden="true"
              >
                {[9, 18, 27].map((yPos, lineIdx) => (
                  <motion.path
                    key={yPos}
                    d={`M 4 ${yPos} Q 28 ${yPos - 5} 48 ${yPos} T 92 ${yPos}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={assessment.hasAirPurifier ? 1.8 : 1.25}
                    strokeLinecap="round"
                    strokeDasharray="6 6"
                    animate={{
                      strokeDashoffset: [24, 0],
                      opacity: assessment.hasAirPurifier || roomState.level === "safe" ? 0.9 : 0.35,
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: assessment.hasAirPurifier ? 1.6 + lineIdx * 0.25 : 2.8,
                      ease: "linear",
                    }}
                  />
                ))}
              </svg>
            </motion.div>
          </div>

          <div className="flex flex-col items-end gap-0.5 shrink-0">
            <span className="text-[10px] font-medium text-foreground-muted">Purifier</span>
            <span className="text-xs font-semibold text-foreground tabular-nums">
              {assessment.hasAirPurifier ? "Active" : `${guidance.recommendedCADR} m³/h`}
            </span>
          </div>
        </div>
      </div>

      <div className="atmosphere-well rounded-2xl p-4 flex items-start gap-3">
        {roomState.level !== "safe" ? (
          <AlertTriangle
            className="w-4 h-4 text-aeris-warning shrink-0 mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
          {guidance.ventilationWarning}
        </p>
      </div>
    </section>
  );
}

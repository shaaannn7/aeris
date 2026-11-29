"use client";

import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceArea,
} from "recharts";
import { AQIStandard, HourlyForecastItem } from "@/types/environment";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { getSlotAqi } from "@/services/environment/outdoor-window-engine";

interface LandingTrendChartProps {
  hourlyForecast: HourlyForecastItem[];
  standard: AQIStandard;
  bestStartIndex: number;
  bestEndIndex: number;
}

export function LandingTrendChart({
  hourlyForecast,
  standard,
  bestStartIndex,
  bestEndIndex,
}: LandingTrendChartProps) {
  const { data, startTimeLabel, endTimeLabel, stops } = useMemo(() => {
    if (!hourlyForecast || hourlyForecast.length === 0) {
      return { data: [], startTimeLabel: undefined, endTimeLabel: undefined, stops: [] };
    }

    const total = hourlyForecast.length;
    const clampedBestStart = Math.max(0, Math.min(total - 1, bestStartIndex));
    const clampedBestEnd = Math.max(clampedBestStart, Math.min(total - 1, bestEndIndex));
    // Include one extra hour after bestEndIndex so the shaded end boundary aligns cleanly with pill end time
    const spanLength = Math.min(total, Math.max(12, clampedBestEnd + 2));

    const visibleSlice = hourlyForecast.slice(0, spanLength);
    const pts = visibleSlice.map((slot, idx) => {
      const aqi = Math.round(getSlotAqi(slot, standard));
      const band = getAQIDetail(aqi, standard);
      const label = new Date(slot.time)
        .toLocaleTimeString("en-IN", { hour: "numeric", hour12: true })
        .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
      return {
        idx,
        time: label,
        aqi,
        bandLabel: band.label,
        colorHex: band.colorHex,
        temp: Math.round(slot.temperatureC),
      };
    });

    const startPt = pts[clampedBestStart] ?? pts[0];
    const endBoundaryIdx = Math.min(pts.length - 1, clampedBestEnd + 1);
    const endPt = pts[endBoundaryIdx] ?? pts[clampedBestEnd] ?? pts[pts.length - 1];

    const gradStops = pts.map((p, i) => ({
      offset: `${pts.length > 1 ? Math.round((i / (pts.length - 1)) * 100) : 0}%`,
      color: p.colorHex,
    }));

    return {
      data: pts,
      startTimeLabel: startPt?.time,
      endTimeLabel: endPt?.time,
      stops: gradStops,
    };
  }, [hourlyForecast, standard, bestStartIndex, bestEndIndex]);

  if (data.length === 0) return null;

  const nowAqi = data[0].aqi;
  const lowestPoint = data.reduce((best, pt) => (pt.aqi < best.aqi ? pt : best), data[0]);
  const windowSuffix =
    startTimeLabel && endTimeLabel ? ` at ${startTimeLabel}–${endTimeLabel}` : "";
  const chartSummary = `AQI forecast: ${nowAqi} now, lowest ${lowestPoint.aqi}${windowSuffix}.`;

  return (
    <div role="img" aria-label={chartSummary} className="h-[132px] w-full min-w-0">
      <p className="sr-only">{chartSummary}</p>
      <ResponsiveContainer width="100%" height={128}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="landingBandStroke" x1="0" y1="0" x2="1" y2="0">
              {stops.map((s, idx) => (
                <stop key={idx} offset={s.offset} stopColor={s.color} />
              ))}
            </linearGradient>
            <linearGradient id="landingBandFill" x1="0" y1="0" x2="1" y2="0">
              {stops.map((s, idx) => (
                <stop key={idx} offset={s.offset} stopColor={s.color} stopOpacity={0.28} />
              ))}
            </linearGradient>
          </defs>
          {startTimeLabel && endTimeLabel && (
            <ReferenceArea
              x1={startTimeLabel}
              x2={endTimeLabel}
              fill="#84E4B5"
              fillOpacity={0.18}
              stroke="rgba(132, 228, 181, 0.55)"
              strokeDasharray="3 3"
            />
          )}
          <XAxis
            dataKey="time"
            tick={{ fill: "#B8C4BF", fontSize: 10 }}
            axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
            tickLine={false}
            interval={2}
          />
          <YAxis
            tick={{ fill: "#B8C4BF", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={34}
          />
          <Tooltip
            cursor={{ stroke: "rgba(132, 228, 181, 0.45)", strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="atmosphere-card rounded-xl px-3 py-2 border border-white/[0.16] text-xs space-y-0.5 shadow-card">
                  <div className="font-semibold text-foreground">{d.time}</div>
                  <div className="font-semibold tabular-nums" style={{ color: d.colorHex }}>
                    {d.aqi} • {d.bandLabel}
                  </div>
                  <div className="text-foreground-secondary tabular-nums">{d.temp}°C</div>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="aqi"
            isAnimationActive={false}
            stroke="url(#landingBandStroke)"
            strokeWidth={2.5}
            fill="url(#landingBandFill)"
            activeDot={{ r: 4, fill: "#F4F7F5", stroke: "#84E4B5", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

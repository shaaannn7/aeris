"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
} from "recharts";
import { TrendingUp, Compass } from "lucide-react";
import { AQIStandard, EnvironmentalSnapshot, HourlyForecastItem } from "@/types/environment";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { formatStandardName } from "@/services/environment/cpcb-aqi";
import { getBestWindow, getSlotAqi } from "@/services/environment/outdoor-window-engine";
import { MotionTabPill } from "@/components/ui/MotionPrimitives";

interface HourlyTrendChartProps {
  hourlyData: HourlyForecastItem[];
  standard: AQIStandard;
}

type MetricType = "aqi" | "pm25" | "pm10";

export function HourlyTrendChart({ hourlyData, standard }: HourlyTrendChartProps) {
  const [metric, setMetric] = useState<MetricType>("aqi");
  const [horizonHours, setHorizonHours] = useState<12 | 24>(12);

  const { chartData, bestStartLabel, bestEndLabel, bestWindowText, gradientStops } = useMemo(() => {
    const pseudoSnapshot = {
      aqi: hourlyData[0] ? Math.round(getSlotAqi(hourlyData[0], standard)) : 120,
      aqiStandard: standard,
      hourlyForecast: hourlyData,
      observedAt: hourlyData[0]?.time || new Date().toISOString(),
      pollutants: {
        pm2_5: { value: hourlyData[0]?.pm2_5 ?? 60 },
        pm10: { value: hourlyData[0]?.pm10 ?? 100 },
      },
      weather: { temperatureC: 22, relativeHumidity: 60, windSpeedKmh: 5, weatherCode: 1 },
    } as EnvironmentalSnapshot;

    const canonical = getBestWindow(pseudoSnapshot);
    const spanLen = Math.min(hourlyData.length, Math.max(horizonHours, canonical.bestEndIndex + 2));
    const slice = hourlyData.slice(0, spanLen);

    const points = slice.map((item) => {
      const date = new Date(item.time);
      const label = date
        .toLocaleTimeString("en-IN", { hour: "numeric", hour12: true })
        .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
      const aqi = Math.round(getSlotAqi(item, standard));
      const band = getAQIDetail(aqi, standard);
      return {
        rawTime: item.time,
        hour: date.getHours(),
        time: label,
        aqi,
        bandLabel: band.label,
        colorHex: band.colorHex,
        pm25: item.pm2_5,
        pm10: item.pm10,
        temp: Math.round(item.temperatureC),
        wind: item.windSpeedKmh,
      };
    });

    const startPt = points[canonical.bestStartIndex] ?? points[0];
    const endBoundaryIdx = Math.min(points.length - 1, canonical.bestEndIndex + 1);
    const endPt =
      points[endBoundaryIdx] ?? points[canonical.bestEndIndex] ?? points[points.length - 1];

    const stops = points.map((p, i) => ({
      offset: `${points.length > 1 ? Math.round((i / (points.length - 1)) * 100) : 0}%`,
      color: p.colorHex,
    }));

    return {
      chartData: points,
      bestStartLabel: startPt?.time,
      bestEndLabel: endPt?.time,
      bestWindowText: canonical.suggestedWindow,
      gradientStops: stops,
    };
  }, [hourlyData, standard, horizonHours]);

  const metricMeta: Record<MetricType, { label: string; unit: string }> = {
    aqi: { label: formatStandardName(standard), unit: "AQI" },
    pm25: { label: "PM2.5 Fine Dust", unit: "µg/m³" },
    pm10: { label: "PM10 Coarse Dust", unit: "µg/m³" },
  };

  const currentMetricVal = chartData[0]?.[metric];
  const minMetricVal =
    chartData.length > 0
      ? chartData.reduce((min, pt) => Math.min(min, pt[metric]), currentMetricVal ?? 0)
      : 0;
  const chartSummary =
    chartData.length > 0
      ? `${metricMeta[metric].label} ${horizonHours}-hour forecast: ${currentMetricVal} ${metricMeta[metric].unit} now, lowest ${minMetricVal} ${metricMeta[metric].unit} (${bestWindowText}).`
      : `${metricMeta[metric].label} forecast unavailable.`;

  return (
    <section
      aria-label="Hourly air quality forecast"
      className="atmosphere-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-accent">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">How the Air Moves Today</h2>
            <p className="text-xs text-foreground-secondary">
              Lower curve feels cleaner outdoors • Colored by AQI band
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chart timeframe"
            className="flex items-center lg-glass-dock p-1 rounded-full"
          >
            {([12, 24] as const).map((hrs) => {
              const active = horizonHours === hrs;
              return (
                <button
                  key={hrs}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setHorizonHours(hrs)}
                  className={`lg-segment relative px-3 min-h-[32px] rounded-full text-[11px] font-medium ${
                    active ? "text-[#a9f5d0] font-semibold" : ""
                  }`}
                >
                  {active && <MotionTabPill layoutId="chart-horizon-pill" variant="mint" />}
                  <span className="relative z-10">{hrs}h</span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Select hourly chart metric"
            className="flex items-center lg-glass-dock p-1 rounded-full"
          >
            {(
              [
                { id: "aqi", label: "AQI" },
                { id: "pm25", label: "PM2.5" },
                { id: "pm10", label: "PM10" },
              ] as const
            ).map((tab) => {
              const active = metric === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMetric(tab.id)}
                  className={`lg-segment relative px-3 min-h-[32px] rounded-full text-[11px] font-medium ${
                    active ? "text-[#a9f5d0] font-semibold" : ""
                  }`}
                >
                  {active && <MotionTabPill layoutId="chart-metric-pill" variant="mint" />}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Best Window Pill Synchronized with Shaded Chart Band */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-accent/10 border border-accent/25 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-accent">
          <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Shaded Best Outdoor Window: {bestWindowText}</span>
        </span>
        <span className="text-foreground-secondary text-[11px]">
          {formatStandardName(standard)}
        </span>
      </div>

      <div role="img" aria-label={chartSummary} className="w-full h-56 sm:h-64 min-w-0">
        <p className="sr-only">{chartSummary}</p>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="bandLineStroke" x1="0" y1="0" x2="1" y2="0">
                {gradientStops.map((s, idx) => (
                  <stop key={idx} offset={s.offset} stopColor={s.color} />
                ))}
              </linearGradient>
              <linearGradient id="bandAreaFill" x1="0" y1="0" x2="1" y2="0">
                {gradientStops.map((s, idx) => (
                  <stop key={idx} offset={s.offset} stopColor={s.color} stopOpacity={0.28} />
                ))}
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="rgba(255, 255, 255, 0.06)"
              strokeDasharray="3 3"
              vertical={false}
            />
            {bestStartLabel && bestEndLabel && (
              <ReferenceArea
                x1={bestStartLabel}
                x2={bestEndLabel}
                fill="#84E4B5"
                fillOpacity={0.14}
                stroke="rgba(132, 228, 181, 0.4)"
                strokeDasharray="3 3"
              />
            )}
            <XAxis
              dataKey="time"
              tick={{ fill: "#98A6A1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={horizonHours <= 12 ? 1 : 3}
            />
            <YAxis
              tick={{ fill: "#98A6A1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: "rgba(132, 228, 181, 0.35)", strokeWidth: 1 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="atmosphere-card rounded-2xl px-3.5 py-2.5 border border-white/[0.16] text-xs space-y-1 shadow-card">
                    <div className="font-semibold text-foreground">{d.time}</div>
                    <div className="font-semibold tabular-nums" style={{ color: d.colorHex }}>
                      {d[metric]} {metricMeta[metric].unit} • {d.bandLabel}
                    </div>
                    <div className="text-foreground-secondary tabular-nums">
                      {d.temp}°C • Breeze {d.wind} km/h
                    </div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey={metric}
              stroke={metric === "aqi" ? "url(#bandLineStroke)" : "#84E4B5"}
              strokeWidth={2.5}
              fillOpacity={1}
              fill={metric === "aqi" ? "url(#bandAreaFill)" : "rgba(132, 228, 181, 0.22)"}
              activeDot={{ r: 5, fill: "#F4F7F5", stroke: "#84E4B5", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

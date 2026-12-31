"use client";

import React, { useMemo, useState } from "react";
import { useAerisStore } from "@/lib/store/aeris-store";
import {
  calculateIndoorGuidance,
  getTailoredIndoorHacks,
} from "@/services/indoor-air/indoor-engine";
import { IndoorHackItem, IndoorRoomAssessment } from "@/types/environment";
import {
  formatStandardName,
  getIndoorRoomState,
  toCpcbEquivalentAqi,
} from "@/services/environment/cpcb-aqi";
import { getBestWindow } from "@/services/environment/outdoor-window-engine";
import { createDefaultIndoorAssessment, INDOOR_AIR_COPY } from "@/config/indoor-air";
import { RoomForm } from "@/components/indoor-air/RoomForm";
import { VentilationCard } from "@/components/indoor-air/VentilationCard";
import { PurifierResult } from "@/components/indoor-air/PurifierResult";
import { IndoorHacksGrid } from "@/components/indoor-air/IndoorHacksGrid";

export default function IndoorAirPage() {
  const { location, snapshot, user, aqiStandard } = useAerisStore();
  const displayAqi = snapshot ? Math.round(snapshot.aqi) : 110;
  const cpcbEquivalentAqi = snapshot
    ? toCpcbEquivalentAqi(displayAqi, aqiStandard, snapshot.pollutants.cpcb_aqi)
    : displayAqi;
  const bestWindowLabel = snapshot ? getBestWindow(snapshot).suggestedWindow : "1:00 PM – 3:00 PM";
  const [hackFilter, setHackFilter] = useState<"All" | IndoorHackItem["category"]>("All");
  const [checkedHacks, setCheckedHacks] = useState<string[]>([]);

  const [assessment, setAssessment] = useState<IndoorRoomAssessment>(() =>
    createDefaultIndoorAssessment(user.householdSize)
  );

  const guidance = useMemo(
    () => calculateIndoorGuidance(assessment, cpcbEquivalentAqi, bestWindowLabel),
    [assessment, cpcbEquivalentAqi, bestWindowLabel]
  );

  const roomState = useMemo(
    () => getIndoorRoomState(cpcbEquivalentAqi, assessment.hasAirPurifier),
    [cpcbEquivalentAqi, assessment.hasAirPurifier]
  );

  const tailoredHacks = useMemo(
    () =>
      getTailoredIndoorHacks(assessment, cpcbEquivalentAqi).filter(
        (h) => hackFilter === "All" || h.category === hackFilter
      ),
    [assessment, cpcbEquivalentAqi, hackFilter]
  );

  const toggleHack = (id: string) => {
    setCheckedHacks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const sqFtApprox = Math.round(assessment.roomAreaSqMeters * 10.764);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">{INDOOR_AIR_COPY.sectionKicker}</span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Keep your{" "}
            <span className="font-serif italic font-normal text-accent">indoor air calm</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Describe a room to calculate the ideal air purifier airflow and safest times to open
            windows based on today&apos;s air in {location.name}.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.05] border border-white/[0.08] text-xs text-foreground-secondary self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
          <span className="tabular-nums">
            Outdoor {location.name}: {displayAqi} {formatStandardName(aqiStandard)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <RoomForm
          assessment={assessment}
          sqFtApprox={sqFtApprox}
          onUpdateAssessment={setAssessment}
        />

        <div className="lg:col-span-7 space-y-5">
          <VentilationCard assessment={assessment} guidance={guidance} roomState={roomState} />
          <PurifierResult guidance={guidance} />
        </div>
      </div>

      <IndoorHacksGrid
        locationName={location.name}
        hackFilter={hackFilter}
        tailoredHacks={tailoredHacks}
        checkedHacks={checkedHacks}
        onFilterChange={setHackFilter}
        onToggleHack={toggleHack}
      />
    </div>
  );
}

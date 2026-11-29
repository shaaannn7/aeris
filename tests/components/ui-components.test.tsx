// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { AQIHeroEditorial } from "@/components/dashboard/AQIHeroEditorial";
import { MobileExpandableTabBar } from "@/components/layout/MobileExpandableTabBar";
import { TabBar } from "@/components/layout/mobile-tab-bar/TabBar";
import DailyPlanPage from "@/app/dashboard/daily-plan/page";
import AssistantPage from "@/app/dashboard/assistant/page";
import { AerisStoreProvider } from "@/lib/store/aeris-store";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { NextRequest } from "next/server";
import { POST as chatPost } from "@/app/api/v1/assistant/chat/route";
import { chatRateLimiter } from "@/lib/rate-limit";
import { EnvironmentalSnapshot, DailyPlan } from "@/types/environment";
import { getAQIDetail } from "@/services/environment/aqi-standards";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

function buildMockSnapshot(aqi: number): EnvironmentalSnapshot {
  const detail = getAQIDetail(aqi, "CPCB");
  const now = new Date();
  const hourlyForecast = Array.from({ length: 12 }, (_, idx) => {
    const slotTime = new Date(now);
    slotTime.setHours(8 + idx, 0, 0, 0);
    return {
      time: slotTime.toISOString(),
      cpcbAqi: Math.max(20, aqi - idx * 8),
      usAqi: Math.max(20, Math.round((aqi - idx * 8) * 0.7)),
      europeanAqi: Math.max(15, Math.round((aqi - idx * 8) * 0.35)),
      pm2_5: Math.max(12, Math.round((aqi - idx * 8) * 0.48)),
      pm10: Math.max(20, Math.round((aqi - idx * 8) * 0.72)),
      o3: 42,
      o3_8h: 40,
      co: 900,
      co_8h: 850,
      no2: 48,
      so2: 14,
      dominantPollutant: "PM2.5",
      temperatureC: 20 + (idx >= 4 && idx <= 7 ? 3 : 0),
      relativeHumidity: 64,
      windSpeedKmh: idx >= 4 && idx <= 7 ? 9 : 4,
      weatherCode: aqi > 150 ? 45 : 1,
    };
  });

  return {
    location: {
      name: "New Delhi",
      region: "Delhi NCR",
      country: "India",
      countryCode: "IN",
      latitude: 28.6139,
      longitude: 77.209,
      timezone: "Asia/Kolkata",
    },
    observedAt: now.toISOString(),
    provider: "Sample/Fallback",
    aqi,
    aqiStandard: "CPCB",
    category: detail.category,
    dominantPollutant: "PM2.5",
    pollutants: {
      pm2_5: { value: 165, unit: "µg/m³", displayName: "PM2.5 Fine Particles" },
      pm10: { value: 255, unit: "µg/m³", displayName: "PM10 Inhalable Dust" },
      carbon_monoxide: { value: 1450, unit: "µg/m³", displayName: "Carbon Monoxide (CO)" },
      nitrogen_dioxide: { value: 64, unit: "µg/m³", displayName: "Nitrogen Dioxide (NO₂)" },
      sulphur_dioxide: { value: 19, unit: "µg/m³", displayName: "Sulphur Dioxide (SO₂)" },
      ozone: { value: 42, unit: "µg/m³", displayName: "Ground-Level Ozone (O₃)" },
      cpcb_aqi: aqi,
      us_aqi: Math.round(aqi * 0.75),
      european_aqi: Math.round(aqi * 0.35),
    },
    weather: {
      temperatureC: 22,
      relativeHumidity: 68,
      precipitationMm: 0,
      windSpeedKmh: 4.2,
      windDirectionDeg: 310,
      weatherCode: 45,
      conditionDescription: aqi > 150 ? "Dense smog, low wind" : "Mainly clear",
    },
    hourlyForecast,
    dataFreshness: "Simulated Demo",
    isDemo: true,
  };
}

function setupBrowserMocks() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = vi.fn();
  }
}

describe("UI Components — Accessibility, Safety & Core Interactions", () => {
  beforeEach(() => {
    setupBrowserMocks();
    localStorage.clear();
    chatRateLimiter.reset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("AQIHeroEditorial displays the correct CPCB band label and colour for every tier", () => {
    const cases = [
      { aqi: 35, expectedLabel: "Good (0–50)", expectedColor: "#6EE7B7" },
      { aqi: 82, expectedLabel: "Satisfactory (51–100)", expectedColor: "#9AE68C" },
      { aqi: 155, expectedLabel: "Moderate (101–200)", expectedColor: "#F5C26B" },
      { aqi: 245, expectedLabel: "Poor (201–300)", expectedColor: "#F49D60" },
      { aqi: 350, expectedLabel: "Very Poor (301–400)", expectedColor: "#F08080" },
      { aqi: 440, expectedLabel: "Severe (401–500)", expectedColor: "#FB7185" },
    ];

    for (const c of cases) {
      const snapshot = buildMockSnapshot(c.aqi);
      const { unmount } = render(
        <AQIHeroEditorial
          snapshot={snapshot}
          locationName="New Delhi"
          countryName="India"
          standard="CPCB"
        />
      );

      const aqiValueEl = screen.getByText(String(c.aqi));
      const bandMatches = screen.getAllByText(c.expectedLabel);

      expect(aqiValueEl).toBeInTheDocument();
      expect(bandMatches.length).toBeGreaterThanOrEqual(1);
      expect(aqiValueEl).toHaveStyle({ color: c.expectedColor });
      for (const bandEl of bandMatches) {
        expect(bandEl).toHaveStyle({ color: c.expectedColor });
      }

      unmount();
    }
  });

  it("MobileExpandableTabBar opens and closes City Card and Family Card while updating aria-expanded", async () => {
    const snapshot = buildMockSnapshot(336);
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => snapshot,
    } as Response);

    render(
      <AerisStoreProvider>
        <MobileExpandableTabBar onOpenCitySearch={vi.fn()} />
      </AerisStoreProvider>
    );

    const cityTrigger = await screen.findByRole("button", {
      name: /Open city and AQI card/i,
    });
    const familyTrigger = screen.getByRole("button", {
      name: /Open family card/i,
    });

    expect(cityTrigger).toHaveAttribute("aria-expanded", "false");
    expect(familyTrigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(cityTrigger);
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toHaveAttribute("id", "mobile-city-sheet");
      expect(
        screen.getByRole("group", { name: "Mobile AQI reporting standard" })
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Close city card" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close city card" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    const reopenedFamilyTrigger = screen.getByRole("button", { name: /Open family card/i });
    expect(reopenedFamilyTrigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(reopenedFamilyTrigger);
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toHaveAttribute("id", "mobile-family-sheet");
      expect(
        screen.getByRole("radiogroup", { name: "Household today status" })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Close family card" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Open family card/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );

    // Explicitly assert TabBar reflects aria-expanded="true" when activeSheet is "city" or "family"
    cleanup();
    const cityRef = React.createRef<HTMLButtonElement>();
    const moreRef = React.createRef<HTMLButtonElement>();
    const familyRef = React.createRef<HTMLButtonElement>();
    const { rerender } = render(
      <TabBar
        pathname="/dashboard"
        locationName="New Delhi"
        stdName="Indian AQI (CPCB)"
        roundedAqi={336}
        aqiDetail={getAQIDetail(336, "CPCB")}
        userName="Arun Sharma"
        userInitials="AS"
        currentFamilyStatus="Everyone home"
        activeSheet="city"
        isMoreRouteActive={false}
        dockHiddenForKeyboard={false}
        prefersReducedMotion={true}
        primaryTabs={[]}
        t={getLocaleStrings("en")}
        cityTriggerRef={cityRef}
        moreTriggerRef={moreRef}
        familyTriggerRef={familyRef}
        onOpenSheet={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /Open city and AQI card/i })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByRole("button", { name: /Open family card/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );

    rerender(
      <TabBar
        pathname="/dashboard/settings"
        locationName="New Delhi"
        stdName="Indian AQI (CPCB)"
        roundedAqi={336}
        aqiDetail={getAQIDetail(336, "CPCB")}
        userName="Arun Sharma"
        userInitials="AS"
        currentFamilyStatus="Everyone home"
        activeSheet="family"
        isMoreRouteActive={true}
        dockHiddenForKeyboard={true}
        prefersReducedMotion={false}
        primaryTabs={[]}
        t={getLocaleStrings("en")}
        cityTriggerRef={cityRef}
        moreTriggerRef={moreRef}
        familyTriggerRef={familyRef}
        onOpenSheet={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /Open city and AQI card/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.getByRole("button", { name: /Open family card/i })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("DailyPlanPage shows a skeleton while loading, then renders an AI plan when the API succeeds", async () => {
    const snapshot = buildMockSnapshot(336);
    let resolveEnv!: (res: Response) => void;
    const deferredEnv = new Promise<Response>((resolve) => {
      resolveEnv = resolve;
    });

    const customPlan: DailyPlan & { provider: string; modelUsed: string } = {
      id: "ai-plan-test",
      date: "2026-11-29",
      city: "New Delhi",
      generalSummary: "AI-calibrated smog schedule for your family.",
      generatedAt: new Date().toISOString(),
      isAiGenerated: true,
      provider: "gemini",
      modelUsed: "gemini-2.5-flash",
      items: [
        {
          id: "ai-routine-1",
          period: "Afternoon",
          section: "routine",
          activity: "Custom AI Afternoon Balcony Stretch",
          suggestedTiming: "1:00 PM – 3:00 PM",
          explanation: "Use the midday mixing dip while avoiding morning smog.",
          environmentalContext: "New Delhi • CPCB 336 (Very Poor)",
          directImpact: "~42% less PM2.5 inhaled",
          difficulty: "Easy",
          estimatedCost: "Free",
          completed: false,
          saved: false,
        },
      ],
    };

    vi.spyOn(global, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/environment")) {
        return deferredEnv;
      }
      if (url.includes("/api/v1/plans/generate")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => customPlan,
        } as Response);
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });

    render(
      <AerisStoreProvider>
        <DailyPlanPage />
      </AerisStoreProvider>
    );

    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: /Your Daily Plan/i })).toBeInTheDocument();

    resolveEnv({
      ok: true,
      status: 200,
      json: async () => snapshot,
    } as Response);

    expect(
      await screen.findByRole("heading", { name: "Custom AI Afternoon Balcony Stretch" })
    ).toBeInTheDocument();
    expect(screen.getByText("AI-calibrated smog schedule for your family.")).toBeInTheDocument();
  });

  it("DailyPlanPage falls back to the deterministic engine when /api/v1/plans/generate fails", async () => {
    const snapshot = buildMockSnapshot(336);
    vi.spyOn(global, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/environment")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => snapshot,
        } as Response);
      }
      if (url.includes("/api/v1/plans/generate")) {
        return Promise.resolve({
          ok: false,
          status: 500,
          json: async () => ({ error: "Gemini temporary outage" }),
        } as Response);
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });

    render(
      <AerisStoreProvider>
        <DailyPlanPage />
      </AerisStoreProvider>
    );

    expect(
      await screen.findByRole("heading", {
        name: /Skip 6:30 AM outdoor walk — move mobility indoors/i,
      })
    ).toBeInTheDocument();
  });

  it("DailyPlanPage displays a friendly rate-limit notice on HTTP 429 from plans API", async () => {
    const snapshot = buildMockSnapshot(336);
    vi.spyOn(global, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/environment")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => snapshot,
        } as Response);
      }
      if (url.includes("/api/v1/plans/generate")) {
        return Promise.resolve({
          ok: false,
          status: 429,
          json: async () => ({
            error: "Too many plan refresh requests. Please wait a minute and try again.",
          }),
        } as Response);
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });

    render(
      <AerisStoreProvider>
        <DailyPlanPage />
      </AerisStoreProvider>
    );

    expect(await screen.findByText(/Too many plan refresh requests/i)).toBeInTheDocument();
  });

  it("AssistantPage prioritizes 'Seek medical care' first when given an urgent clinical symptom message", async () => {
    const snapshot = buildMockSnapshot(336);
    vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/environment")) {
        return {
          ok: true,
          status: 200,
          json: async () => snapshot,
        } as Response;
      }
      if (url.includes("/api/v1/assistant/chat")) {
        const req = new NextRequest("http://localhost:3000/api/v1/assistant/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.10.10.42",
          },
          body: init?.body as string,
        });
        const res = await chatPost(req);
        return res as unknown as Response;
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    render(
      <AerisStoreProvider>
        <AssistantPage />
      </AerisStoreProvider>
    );

    const inputEl = await screen.findByLabelText(/Ask AERIS a question about today's air quality/i);
    expect(inputEl).toHaveAttribute("maxLength", "500");

    fireEvent.change(inputEl, {
      target: { value: "My father has severe breathlessness and chest pain right now" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ask question" }));

    const logRegion = screen.getByRole("log");
    expect(logRegion).toHaveAttribute("aria-live", "polite");

    const seekCareText = await screen.findByText(/SEEK MEDICAL CARE NOW/i);
    expect(seekCareText).toBeInTheDocument();

    // Ensure urgent medical notice leads the assistant bubble before any environmental detail
    const bubbleText = (seekCareText.closest("div")?.textContent || "").trim();
    expect(bubbleText.toLowerCase()).toMatch(/^(seek medical care|urgent medical|call)/);
  });
});

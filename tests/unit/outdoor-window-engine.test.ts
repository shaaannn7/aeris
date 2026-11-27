import { describe, it, expect } from "vitest";
import {
  calculateOutdoorFitness,
  evaluateOutdoorWindows,
} from "@/services/environment/outdoor-window-engine";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";

describe("Smart Outdoor Window Engine", () => {
  const dummyLocation = {
    name: "Jaipur",
    country: "India",
    latitude: 26.9124,
    longitude: 75.7873,
  };

  it("computes reasonable fitness scores for varying pollution levels", () => {
    const cleanSlot = {
      time: new Date().toISOString(),
      usAqi: 35,
      europeanAqi: 15,
      pm2_5: 8.5,
      pm10: 20,
      temperatureC: 22,
      relativeHumidity: 50,
      windSpeedKmh: 12,
      weatherCode: 1,
    };

    const cleanScore = calculateOutdoorFitness(cleanSlot, "running");
    expect(cleanScore).toBeGreaterThan(70);

    const pollutedSlot = {
      time: new Date().toISOString(),
      usAqi: 240,
      europeanAqi: 85,
      pm2_5: 120,
      pm10: 250,
      temperatureC: 38,
      relativeHumidity: 30,
      windSpeedKmh: 2,
      weatherCode: 2,
    };

    const pollutedScore = calculateOutdoorFitness(pollutedSlot, "running");
    expect(pollutedScore).toBeLessThan(35);
  });

  it("evaluates 24h snapshot and recommends a non-empty window", () => {
    const snapshot = generateRealisticDemoSnapshot(dummyLocation, "US");
    const rec = evaluateOutdoorWindows(snapshot, "running");

    expect(rec.suggestedWindow).toBeDefined();
    expect(rec.suggestedWindow.length).toBeGreaterThan(0);
    expect(rec.score).toBeGreaterThanOrEqual(0);
    expect(rec.score).toBeLessThanOrEqual(100);
    expect(rec.hourlyFitness.length).toBe(24);
  });

  it("accurately detects when all windows are poor", () => {
    const snapshot = generateRealisticDemoSnapshot(dummyLocation, "US");
    // Artificially make all hourly slots severe
    snapshot.hourlyForecast.forEach((slot) => {
      slot.usAqi = 280;
    });

    const rec = evaluateOutdoorWindows(snapshot, "running");
    expect(rec.allWindowsPoor).toBe(true);
    expect(rec.reasoning).toContain("Pollution levels exceed recommended safety limits");
  });
});

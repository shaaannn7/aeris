import { describe, it, expect } from "vitest";
import {
  getUSAQICategory,
  getEuropeanAQICategory,
  getAQIDetail,
  getWeatherConditionDescription,
} from "@/services/environment/aqi-standards";

describe("AQI Standards & Categorization", () => {
  it("correctly classifies US AQI breakpoints", () => {
    expect(getUSAQICategory(25).category).toBe("Good");
    expect(getUSAQICategory(50).category).toBe("Good");
    expect(getUSAQICategory(51).category).toBe("Moderate");
    expect(getUSAQICategory(100).category).toBe("Moderate");
    expect(getUSAQICategory(105).category).toBe("Unhealthy for Sensitive Groups");
    expect(getUSAQICategory(150).category).toBe("Unhealthy for Sensitive Groups");
    expect(getUSAQICategory(151).category).toBe("Unhealthy");
    expect(getUSAQICategory(200).category).toBe("Unhealthy");
    expect(getUSAQICategory(250).category).toBe("Very Unhealthy");
    expect(getUSAQICategory(350).category).toBe("Hazardous");
  });

  it("correctly classifies European AQI breakpoints", () => {
    expect(getEuropeanAQICategory(15).category).toBe("Good");
    expect(getEuropeanAQICategory(35).category).toBe("Moderate");
    expect(getEuropeanAQICategory(55).category).toBe("Unhealthy for Sensitive Groups");
    expect(getEuropeanAQICategory(75).category).toBe("Unhealthy");
    expect(getEuropeanAQICategory(95).category).toBe("Very Unhealthy");
    expect(getEuropeanAQICategory(110).category).toBe("Hazardous");
  });

  it("dispatches standard correctly via getAQIDetail", () => {
    const usDetail = getAQIDetail(45, "US");
    expect(usDetail.category).toBe("Good");

    const euDetail = getAQIDetail(45, "EU");
    expect(euDetail.category).toBe("Unhealthy for Sensitive Groups");
  });

  it("translates WMO weather codes into descriptive human text", () => {
    expect(getWeatherConditionDescription(0)).toBe("Clear sky");
    expect(getWeatherConditionDescription(2)).toBe("Partly cloudy");
    expect(getWeatherConditionDescription(45)).toBe("Foggy / Hazy");
    expect(getWeatherConditionDescription(61)).toBe("Rain showers");
    expect(getWeatherConditionDescription(95)).toBe("Thunderstorm");
  });
});

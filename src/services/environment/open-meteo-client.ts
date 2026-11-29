import { LocationInfo } from "@/types/environment";

const GEOCODING_BASE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const AIR_QUALITY_BASE_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const WEATHER_BASE_URL = "https://api.open-meteo.com/v1/forecast";

export interface OpenMeteoAirQualityResponse {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  hourly: {
    time: string[];
    pm10: (number | null)[];
    pm2_5: (number | null)[];
    carbon_monoxide: (number | null)[];
    nitrogen_dioxide: (number | null)[];
    sulphur_dioxide: (number | null)[];
    ozone: (number | null)[];
    dust?: (number | null)[];
    aerosol_optical_depth?: (number | null)[];
    uv_index?: (number | null)[];
    us_aqi?: (number | null)[];
    european_aqi?: (number | null)[];
  };
}

export interface OpenMeteoWeatherResponse {
  latitude: number;
  longitude: number;
  current?: {
    time: string;
    temperature_2m: number;
    apparent_temperature?: number;
    surface_pressure?: number;
    uv_index?: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    wind_speed_10m: number[];
    weather_code: number[];
  };
}

interface OpenMeteoGeocodeResult {
  name: string;
  admin1?: string;
  admin2?: string;
  country: string;
  country_code?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export async function searchLocations(query: string, count: number = 5): Promise<LocationInfo[]> {
  try {
    const url = new URL(GEOCODING_BASE_URL);
    url.searchParams.set("name", query.trim());
    url.searchParams.set("count", String(count));
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "AERIS-Environmental-Platform/2.0" },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`Geocoding HTTP ${res.status}: ${res.statusText}`);
    }

    const data = (await res.json()) as { results?: OpenMeteoGeocodeResult[] };
    if (!data.results || !Array.isArray(data.results)) {
      return [];
    }

    return data.results.map((item) => ({
      name: item.name,
      region: item.admin1 || item.admin2 || "",
      country: item.country,
      countryCode: item.country_code,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone || "auto",
    }));
  } catch (err) {
    console.error("Open-Meteo Geocoding failed:", err);
    return [];
  }
}

export async function fetchAirQualityData(
  latitude: number,
  longitude: number
): Promise<OpenMeteoAirQualityResponse | null> {
  try {
    const url = new URL(AIR_QUALITY_BASE_URL);
    url.searchParams.set("latitude", String(latitude));
    url.searchParams.set("longitude", String(longitude));
    url.searchParams.set(
      "hourly",
      "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,aerosol_optical_depth,uv_index,us_aqi,european_aqi"
    );
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("past_days", "1");
    url.searchParams.set("forecast_days", "3");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "AERIS-Environmental-Platform/2.0" },
      next: { revalidate: 600 },
    });

    if (!res.ok) {
      throw new Error(`Air Quality HTTP ${res.status}: ${res.statusText}`);
    }

    return await res.json();
  } catch (err) {
    console.error("Open-Meteo Air Quality fetch failed:", err);
    return null;
  }
}

export async function fetchWeatherData(
  latitude: number,
  longitude: number
): Promise<OpenMeteoWeatherResponse | null> {
  try {
    const url = new URL(WEATHER_BASE_URL);
    url.searchParams.set("latitude", String(latitude));
    url.searchParams.set("longitude", String(longitude));
    url.searchParams.set(
      "current",
      "temperature_2m,apparent_temperature,surface_pressure,uv_index,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m"
    );
    url.searchParams.set(
      "hourly",
      "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code"
    );
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("past_days", "1");
    url.searchParams.set("forecast_days", "3");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "AERIS-Environmental-Platform/2.0" },
      next: { revalidate: 600 },
    });

    if (!res.ok) {
      throw new Error(`Weather HTTP ${res.status}: ${res.statusText}`);
    }

    return await res.json();
  } catch (err) {
    console.error("Open-Meteo Weather fetch failed:", err);
    return null;
  }
}

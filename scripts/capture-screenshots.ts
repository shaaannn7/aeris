/**
 * Captures desktop (1440x900) and mobile (390x844) screenshots of AERIS at deviceScaleFactor 2
 * using the app's built-in late-November winter smog sample generator for consistent telemetry.
 *
 * Run against a running dev server (`npm run dev` on http://127.0.0.1:3000):
 *   npx --yes -p playwright -p tsx tsx scripts/capture-screenshots.ts
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import type { Page } from "playwright";
import { INDIAN_CITY_PRESETS } from "../src/lib/store/aeris-store";
import { generateRealisticDemoSnapshot } from "../src/services/environment/normalizer";
import { generateDailyPlan } from "../src/services/planner/daily-planner-engine";
import { AQIStandard, LocationInfo } from "../src/types/environment";

const BASE_URL = process.env.AERIS_BASE_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve(process.cwd(), "docs/screenshots");
const WINTER_REF_DATE = new Date("2026-11-26T09:00:00+05:30");

function loadPlaywright() {
  const req = createRequire(import.meta.url);
  try {
    return req("playwright") as typeof import("playwright");
  } catch {
    const binDir = process.env.PATH?.split(":")[0] || "";
    const npxNodeModules = path.resolve(binDir, "..");
    return req(path.join(npxNodeModules, "playwright")) as typeof import("playwright");
  }
}

function resolveExecutablePath(): string | undefined {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const localChrome = "/home/shan/.local/chrome/opt/google/chrome/chrome";
  return fs.existsSync(localChrome) ? localChrome : undefined;
}

async function attachWinterSmogMock(page: Page) {
  await page.route("**/api/v1/environment**", async (route) => {
    const url = new URL(route.request().url());
    const cityName = url.searchParams.get("cityName") || "New Delhi";
    const standard = (url.searchParams.get("standard") || "CPCB") as AQIStandard;
    const preset = INDIAN_CITY_PRESETS.find((c) => c.name === cityName);
    const location: LocationInfo = preset ?? {
      name: cityName,
      country: "India",
      latitude: Number(url.searchParams.get("lat") || 28.6139),
      longitude: Number(url.searchParams.get("lon") || 77.209),
    };
    const snapshot = generateRealisticDemoSnapshot(location, standard, WINTER_REF_DATE);
    snapshot.observedAt = new Date().toISOString();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(snapshot),
    });
  });

  await page.route("**/api/v1/plans/generate", async (route) => {
    const body = route.request().postDataJSON() as Record<string, any>;
    const cityName = body?.city || "New Delhi";
    const standard = (body?.preferredStandard || "CPCB") as AQIStandard;
    const location: LocationInfo =
      INDIAN_CITY_PRESETS.find((c) => c.name === cityName) ?? INDIAN_CITY_PRESETS[0];
    const snapshot = generateRealisticDemoSnapshot(location, standard, WINTER_REF_DATE);
    const plan = generateDailyPlan(
      snapshot,
      {
        city: cityName,
        lifestyle: body?.lifestyle,
        householdSize: body?.householdSize,
        householdFocus: body?.householdFocus,
        commuteType: body?.commuteType,
        commuteDistanceKm: body?.commuteDistanceKm,
        areaType: body?.areaType,
        healthFlags: body?.healthFlags,
        hasPurifier: body?.hasPurifier,
        purifierRoomSizeSqm: body?.purifierRoomSizeSqm,
        budgetLevel: body?.budgetLevel,
        language: body?.language,
        familyStatus: body?.familyStatus,
      },
      standard
    );
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ...plan,
        provider: "fallback",
        modelUsed: "Deterministic Rule Engine",
      }),
    });
  });
}

async function waitForUiSettle(page: Page, extraMs = 1100) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForTimeout(extraMs);
}

function optimizePng(filePath: string) {
  const sizeKb = fs.statSync(filePath).size / 1024;
  if (sizeKb > 470) {
    try {
      execFileSync(
        "magick",
        [filePath, "-strip", "-colors", "96", "-define", "png:compression-level=9", filePath],
        { stdio: "ignore" }
      );
    } catch {
      // ImageMagick unavailable; keep raw file
    }
  } else {
    try {
      execFileSync("magick", [filePath, "-strip", "-define", "png:compression-level=9", filePath], {
        stdio: "ignore",
      });
    } catch {
      // ImageMagick unavailable
    }
  }
  const finalKb = Math.round(fs.statSync(filePath).size / 1024);
  console.log(`Captured ${path.basename(filePath)} (${finalKb} KB)`);
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    headless: true,
    executablePath: resolveExecutablePath(),
    args: ["--no-sandbox", "--disable-gpu"],
  });

  try {
    // ── Desktop (1440x900) ───────────────────────────────────────────
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: "dark",
    });
    const page = await desktopCtx.newPage();
    await attachWinterSmogMock(page);

    // 1. Landing hero with live AQI card
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recharts-area-curve", { timeout: 15000 }).catch(() => {});
    await waitForUiSettle(page, 1400);
    const landingPath = path.join(OUT_DIR, "landing.png");
    await page.screenshot({ path: landingPath });
    optimizePng(landingPath);

    // 2. Dashboard (/dashboard)
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded" });
    await waitForUiSettle(page, 1400);
    const dashboardPath = path.join(OUT_DIR, "dashboard.png");
    await page.screenshot({ path: dashboardPath });
    optimizePng(dashboardPath);

    // 3. Daily Plan (/dashboard/daily-plan) with one "How we calculated this" expanded
    await page.goto(`${BASE_URL}/dashboard/daily-plan`, { waitUntil: "domcontentloaded" });
    await waitForUiSettle(page, 1200);
    const calcBtn = page.locator('button[aria-expanded="false"]', { hasText: /How we calculated this/i }).first();
    if (await calcBtn.isVisible()) {
      await calcBtn.click();
      await page.waitForTimeout(450);
    }
    await waitForUiSettle(page, 600);
    const dailyPlanPath = path.join(OUT_DIR, "daily-plan.png");
    await page.screenshot({ path: dailyPlanPath });
    optimizePng(dailyPlanPath);

    // 4. AI Coach (/dashboard/assistant) with one answered question
    await page.goto(`${BASE_URL}/dashboard/assistant`, { waitUntil: "domcontentloaded" });
    await waitForUiSettle(page, 900);
    const starterBtn = page.locator("button", { hasText: /Can my kid play cricket today\?/i }).first();
    if (await starterBtn.isVisible()) {
      await starterBtn.click();
      await page.waitForSelector("text=Best window", { timeout: 10000 }).catch(() => {});
      await waitForUiSettle(page, 1000);
    }
    const assistantPath = path.join(OUT_DIR, "assistant.png");
    await page.screenshot({ path: assistantPath });
    optimizePng(assistantPath);

    // 5. Indoor Care (/dashboard/indoor-air)
    await page.goto(`${BASE_URL}/dashboard/indoor-air`, { waitUntil: "domcontentloaded" });
    await waitForUiSettle(page, 1200);
    const indoorPath = path.join(OUT_DIR, "indoor-air.png");
    await page.screenshot({ path: indoorPath });
    optimizePng(indoorPath);

    // 6. Society Clean Air Hub (/dashboard/community)
    await page.goto(`${BASE_URL}/dashboard/community`, { waitUntil: "domcontentloaded" });
    await waitForUiSettle(page, 1000);
    const previewSocietyBtn = page.locator("button", { hasText: /DELHI-VASANT-RWA/i }).first();
    if (await previewSocietyBtn.isVisible()) {
      await previewSocietyBtn.click();
      await waitForUiSettle(page, 1100);
    }
    const communityPath = path.join(OUT_DIR, "community.png");
    await page.screenshot({ path: communityPath });
    optimizePng(communityPath);

    await desktopCtx.close();

    // ── Mobile (390x844) ─────────────────────────────────────────────
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      colorScheme: "dark",
      hasTouch: true,
      isMobile: true,
    });
    const mPage = await mobileCtx.newPage();
    await attachWinterSmogMock(mPage);

    await mPage.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded" });
    await mPage.waitForSelector(".recharts-surface", { timeout: 10000 }).catch(() => {});
    await waitForUiSettle(mPage, 1400);
    const mobileTodayPath = path.join(OUT_DIR, "mobile-today.png");
    await mPage.screenshot({ path: mobileTodayPath });
    optimizePng(mobileTodayPath);

    // City card
    await mPage.locator('[aria-controls="mobile-city-sheet"]').click();
    await mPage.waitForTimeout(800);
    const mobileCityPath = path.join(OUT_DIR, "mobile-city-card.png");
    await mPage.screenshot({ path: mobileCityPath });
    optimizePng(mobileCityPath);
    await mPage.keyboard.press("Escape");
    await mPage.waitForTimeout(550);

    // Family card
    await mPage.locator('[aria-controls="mobile-family-sheet"]').click();
    await mPage.waitForTimeout(800);
    const mobileFamilyPath = path.join(OUT_DIR, "mobile-family-card.png");
    await mPage.screenshot({ path: mobileFamilyPath });
    optimizePng(mobileFamilyPath);
    await mPage.keyboard.press("Escape");
    await mPage.waitForTimeout(550);

    // More grid
    await mPage.locator('[aria-controls="mobile-more-sheet"]').click();
    await mPage.waitForTimeout(800);
    const mobileMorePath = path.join(OUT_DIR, "mobile-more.png");
    await mPage.screenshot({ path: mobileMorePath });
    optimizePng(mobileMorePath);

    await mobileCtx.close();
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});

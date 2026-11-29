// @vitest-environment jsdom
import React, { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { AerisStoreProvider, INDIAN_CITY_PRESETS, useAerisStore } from "@/lib/store/aeris-store";
import { handleLiquidPointerMove } from "@/lib/ui/liquid-glass";
import { AERIS_DURATION, AERIS_EASE, AERIS_SPRINGS } from "@/lib/ui/motion-tokens";
import { generateRealisticDemoSnapshot } from "@/services/environment/normalizer";
import { generateDailyPlan } from "@/services/planner/daily-planner-engine";

function StoreHarness({ onReady }: { onReady: (store: ReturnType<typeof useAerisStore>) => void }) {
  const store = useAerisStore();
  useEffect(() => {
    onReady(store);
  }, [store, onReady]);
  return (
    <div>
      <span data-testid="loc-name">{store.location.name}</span>
      <span data-testid="std">{store.aqiStandard}</span>
      <span data-testid="lang">{store.language}</span>
      <span data-testid="saved-co2">{store.totalSavedKgCO2e}</span>
      <span data-testid="toast-msg">{store.toast?.message || ""}</span>
    </div>
  );
}

describe("Store Actions & UI Utilities", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("throws a clear error when useAerisStore is called outside AerisStoreProvider", () => {
    function Broken() {
      useAerisStore();
      return null;
    }
    expect(() => render(<Broken />)).toThrow(/must be used within an AerisStoreProvider/i);
  });

  it("exercises AerisStoreProvider mutations, undo impact logging, and force refresh errors", async () => {
    const snap = generateRealisticDemoSnapshot(INDIAN_CITY_PRESETS[0], "CPCB");
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => snap,
    } as Response);

    let latestStore!: ReturnType<typeof useAerisStore>;
    render(
      <AerisStoreProvider>
        <StoreHarness
          onReady={(s) => {
            latestStore = s;
          }}
        />
      </AerisStoreProvider>
    );

    await waitFor(() => {
      expect(latestStore.snapshot).not.toBeNull();
    });

    const plan = generateDailyPlan(snap, { language: "en" });

    act(() => {
      latestStore.setAqiStandard("US");
      latestStore.setLanguage("hi");
      latestStore.updateUserPreferences({
        familyStatus: "Someone unwell",
        societyCode: "GREEN-42",
      });
      latestStore.setDailyPlan(plan);
    });

    expect(screen.getByTestId("std").textContent).toBe("US");
    expect(screen.getByTestId("lang").textContent).toBe("hi");

    act(() => {
      latestStore.togglePlanItemCompleted(plan.items[0].id);
    });
    expect(latestStore.dailyPlan?.items[0].completed).toBe(true);

    let addedId = "";
    act(() => {
      addedId = latestStore.logImpactAction({
        actionId: "act-test",
        title: "Metro ride test",
        category: "Transportation",
        quantity: 10,
        unit: "km",
        savedKgCO2e: 1.5,
      });
    });
    expect(latestStore.totalSavedKgCO2e).toBeGreaterThan(5);

    act(() => {
      latestStore.removeImpactAction(addedId);
    });
    // Invoke Undo callback from toast before dismissing
    act(() => {
      latestStore.toast?.onAction?.();
      latestStore.dismissToast();
    });
    expect(screen.getByTestId("toast-msg").textContent).toBe("");

    // Location change + failed force refresh
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 500 } as Response);
    await act(async () => {
      latestStore.setLocation(INDIAN_CITY_PRESETS[1]);
      await latestStore.refreshEnvironmentalData(true);
    });
    expect(screen.getByTestId("loc-name").textContent).toBe("Jaipur");
  });

  it("updates liquid-glass CSS coordinates on mouse pointer moves and ignores non-mouse/zero-rect targets", () => {
    const el = document.createElement("button");
    el.getBoundingClientRect = () => ({ left: 10, top: 20, width: 100, height: 50 }) as DOMRect;

    handleLiquidPointerMove({
      pointerType: "mouse",
      clientX: 60,
      clientY: 45,
      currentTarget: el,
    } as unknown as React.PointerEvent<HTMLElement>);

    expect(el.style.getPropertyValue("--lg-x")).toBe("50%");
    expect(el.style.getPropertyValue("--lg-y")).toBe("50%");

    el.style.removeProperty("--lg-x");
    handleLiquidPointerMove({
      pointerType: "touch",
      clientX: 60,
      clientY: 45,
      currentTarget: el,
    } as unknown as React.PointerEvent<HTMLElement>);
    expect(el.style.getPropertyValue("--lg-x")).toBe("");

    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 }) as DOMRect;
    handleLiquidPointerMove({
      pointerType: "mouse",
      clientX: 10,
      clientY: 10,
      currentTarget: el,
    } as unknown as React.PointerEvent<HTMLElement>);
    expect(el.style.getPropertyValue("--lg-x")).toBe("");

    expect(AERIS_DURATION.fast).toBeLessThan(AERIS_DURATION.editorial);
    expect(AERIS_EASE.smooth).toHaveLength(4);
    expect(AERIS_SPRINGS.pill.type).toBe("spring");
  });
});

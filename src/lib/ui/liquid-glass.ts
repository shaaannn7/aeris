import React from "react";

/**
 * Updates CSS `--lg-x` and `--lg-y` cursor lighting variables so Liquid Glass
 * surfaces bend specular reflections around pointer coordinates cleanly.
 */
export function handleLiquidPointerMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
  const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
  el.style.setProperty("--lg-x", `${xPct}%`);
  el.style.setProperty("--lg-y", `${yPct}%`);
}

export const liquidPointerProps = {
  onPointerMove: handleLiquidPointerMove,
};

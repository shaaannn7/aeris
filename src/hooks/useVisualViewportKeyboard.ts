"use client";

import { useEffect, useState } from "react";

const TEXT_INPUT_TYPES = new Set([
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
]);

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === "TEXTAREA") return true;
  if (el.tagName === "INPUT") {
    const input = el as HTMLInputElement;
    return TEXT_INPUT_TYPES.has((input.type || "text").toLowerCase());
  }
  return false;
}

/**
 * Tracks mobile software keyboard visibility via `window.visualViewport`
 * plus focus inside `#main-content` editable fields so floating bottom docks
 * never obscure the AI Coach input bar or virtual keyboard on Android/iOS.
 */
export function useVisualViewportKeyboard() {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const recompute = () => {
      const vv = window.visualViewport;
      const viewportShrink = vv
        ? window.innerHeight - vv.height - vv.offsetTop > 100
        : false;

      const mainEl = document.getElementById("main-content");
      const activeEl = document.activeElement;
      const focusedInsideMain = Boolean(
        mainEl && activeEl && mainEl.contains(activeEl) && isEditableElement(activeEl)
      );

      setIsKeyboardOpen(viewportShrink || focusedInsideMain);
    };

    recompute();

    const vv = window.visualViewport;
    vv?.addEventListener("resize", recompute);
    vv?.addEventListener("scroll", recompute);
    window.addEventListener("focusin", recompute);
    window.addEventListener("focusout", recompute);
    window.addEventListener("resize", recompute);

    return () => {
      vv?.removeEventListener("resize", recompute);
      vv?.removeEventListener("scroll", recompute);
      window.removeEventListener("focusin", recompute);
      window.removeEventListener("focusout", recompute);
      window.removeEventListener("resize", recompute);
    };
  }, []);

  return { isKeyboardOpen };
}

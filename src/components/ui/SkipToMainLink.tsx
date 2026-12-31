import React from "react";

/** Accessible keyboard skip link targeting the page main landmark (#main-content). */
export function SkipToMainLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-accent focus:text-background focus:text-xs focus:font-semibold"
    >
      Skip to main content
    </a>
  );
}

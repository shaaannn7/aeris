import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import { AerisStoreProvider } from "@/lib/store/aeris-store";
import { ToastRegion } from "@/components/ui/ToastRegion";
import { MotionProvider } from "@/components/ui/MotionPrimitives";

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const serifFont = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#090C0E",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  title: {
    default: "AERIS — Breathe Smarter. Live Healthier.",
    template: "%s | AERIS",
  },
  description:
    "Your personal environmental companion for cleaner outdoor exercise windows, healthier indoor air, and sustainable everyday choices.",
  openGraph: {
    title: "AERIS — Breathe Smarter. Live Healthier.",
    description:
      "Understand the air around you and plan your day with live pollution forecasts, indoor purifier guidance, and carbon savings.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AERIS — Breathe Smarter. Live Healthier.",
    description:
      "Real-time air quality insights, outdoor activity timing windows, indoor CADR guidance, and carbon tracking.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${sansFont.variable} ${serifFont.variable} ${monoFont.variable}`}
    >
      <body className="bg-background text-foreground font-sans min-h-dvh antialiased selection:bg-accent/25 selection:text-foreground">
        <MotionProvider>
          <AerisStoreProvider>
            {children}
            <ToastRegion />
          </AerisStoreProvider>
        </MotionProvider>
      </body>
    </html>
  );
}

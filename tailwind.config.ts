import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#090C0E",
        "secondary-bg": "#0E1316",
        surface: {
          DEFAULT: "#12181C",
          elevated: "#182026",
          hover: "#1E2830",
          subtle: "#0D1215",
        },
        foreground: {
          DEFAULT: "#F4F7F5",
          secondary: "#B8C4BF",
          muted: "#98A6A1",
        },
        accent: {
          DEFAULT: "#84E4B5",
          secondary: "#60C896",
          hover: "#9BECBE",
          subtle: "rgba(132, 228, 181, 0.12)",
        },
        aeris: {
          warning: "#F5C26B",
          danger: "#FB7185",
          success: "#6EE7B7",
          good: "#6EE7B7",
          satisfactory: "#9AE68C",
          moderate: "#F5C26B",
          poor: "#F49D60",
          veryPoor: "#F08080",
          severe: "#FB7185",
        },
      },
      borderRadius: {
        DEFAULT: "0.75rem",
        md: "0.625rem",
        lg: "0.875rem",
        xl: "1.125rem",
        "2xl": "1.5rem",
        "3xl": "1.875rem",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        subtle: "0 2px 8px -2px rgba(0, 0, 0, 0.35)",
        card: "0 18px 42px -14px rgba(0, 0, 0, 0.55)",
        bevel: "inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;

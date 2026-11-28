import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      colors: {
        sidebar: {
          DEFAULT: "var(--bg-sidebar)",
          hover: "var(--bg-sidebar-hover)",
        },
        primary: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
        },
        page: "var(--bg-page)",
        surface: {
          DEFAULT: "var(--bg-surface)",
          subtle: "var(--bg-surface-subtle)",
          hover: "var(--bg-row-hover)",
        },
        border: {
          DEFAULT: "var(--border-subtle)",
        },
        ink: {
          DEFAULT: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
        success: {
          bg: "var(--success-bg)",
          text: "var(--success-text)",
        },
        alert: {
          bg: "var(--alert-bg)",
          text: "var(--alert-text)",
        },
        warning: {
          bg: "var(--warning-bg)",
          text: "var(--warning-text)",
        },
        aqi: {
          good: {
            DEFAULT: "var(--aqi-good)",
            tint: "var(--aqi-good-tint)",
            badge: "var(--aqi-good-badge-bg)",
            text: "var(--aqi-good-badge-text)",
          },
          moderate: {
            DEFAULT: "var(--aqi-moderate)",
            tint: "var(--aqi-moderate-tint)",
            badge: "var(--aqi-moderate-badge-bg)",
            text: "var(--aqi-moderate-badge-text)",
          },
          sensitive: {
            DEFAULT: "var(--aqi-sensitive)",
            tint: "var(--aqi-sensitive-tint)",
            badge: "var(--aqi-sensitive-badge-bg)",
            text: "var(--aqi-sensitive-badge-text)",
          },
          unhealthy: {
            DEFAULT: "var(--aqi-unhealthy)",
            tint: "var(--aqi-unhealthy-tint)",
            badge: "var(--aqi-unhealthy-badge-bg)",
            text: "var(--aqi-unhealthy-badge-text)",
          },
          "very-unhealthy": {
            DEFAULT: "var(--aqi-very-unhealthy)",
            tint: "var(--aqi-very-unhealthy-tint)",
            badge: "var(--aqi-very-unhealthy-badge-bg)",
            text: "var(--aqi-very-unhealthy-badge-text)",
          },
          hazardous: {
            DEFAULT: "var(--aqi-hazardous)",
            tint: "var(--aqi-hazardous-tint)",
            badge: "var(--aqi-hazardous-badge-bg)",
            text: "var(--aqi-hazardous-badge-text)",
          },
        },
      },
      borderRadius: {
        card: "var(--radius-card)",
        tile: "var(--radius-tile)",
        control: "var(--radius-control)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
      },
      fontSize: {
        "page-title": ["2.625rem", { lineHeight: "1.14", letterSpacing: "-0.02em", fontWeight: "700" }],
        "page-subtitle": ["1.0625rem", { lineHeight: "1.5", fontWeight: "400" }],
        "card-title": ["1.1875rem", { lineHeight: "1.35", fontWeight: "600" }],
        "hero-aqi": ["5rem", { lineHeight: "1", letterSpacing: "-0.03em", fontWeight: "700" }],
        "metric-val": ["1.875rem", { lineHeight: "1.15", letterSpacing: "-0.015em", fontWeight: "700" }],
        "metric-label": ["0.8125rem", { lineHeight: "1.4", fontWeight: "500" }],
      },
    },
  },
  plugins: [],
};
export default config;

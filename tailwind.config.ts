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
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        mist: {
          50: "#f7faf8",
          100: "#eef4f0",
          200: "#d8e6dd",
          300: "#b5d1c0",
          500: "#4c7c64",
          700: "#26523e",
          900: "#122b20",
        },
        haze: {
          50: "#fdf8f2",
          100: "#faedd9",
          500: "#c96f28",
          700: "#8f4212",
        },
      },
    },
  },
  plugins: [],
};
export default config;

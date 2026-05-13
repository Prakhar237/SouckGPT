import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#0A0A0C",
        panel: "#0F0F12",
        elevated: "#141418",
        line: {
          DEFAULT: "rgba(255,255,255,0.06)",
          strong: "rgba(255,255,255,0.10)",
          softer: "rgba(255,255,255,0.04)",
        },
        ink: {
          DEFAULT: "#F5F5F7",
          mute: "#A1A1AA",
          subtle: "#71717A",
          dim: "#52525B",
        },
        iris: {
          violet: "#8B5CF6",
          pink: "#EC4899",
          peach: "#F59E0B",
          cyan: "#22D3EE",
        },
      },
      fontFamily: {
        sans: ["Montserrat", "system-ui", "-apple-system", "sans-serif"],
        display: ["\"Playfair Display\"", "Georgia", "serif"],
        ui: ["Manrope", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "fade-in-up": "fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
        "pulse-soft": "pulseSoft 2.4s ease-in-out infinite",
        "blink": "blink 1s steps(1) infinite",
        "spin-slow": "spin 8s linear infinite",
        "float": "float 8s ease-in-out infinite",
        "orb-rotate": "orbRotate 18s linear infinite",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        blink: {
          "0%, 50%": { opacity: "1" },
          "51%, 100%": { opacity: "0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        orbRotate: { to: { transform: "rotate(360deg)" } },
      },
      boxShadow: {
        "card": "0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px rgba(0,0,0,0.35)",
        "soft": "0 0 0 1px rgba(255,255,255,0.04), 0 12px 40px rgba(0,0,0,0.5)",
      },
    },
  },
  plugins: [],
};

export default config;

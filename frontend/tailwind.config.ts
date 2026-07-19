import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Base surfaces
        bg: {
          base: "#0A0D12",
          surface: "#111620",
          elevated: "#1A2030",
          overlay: "#0D1119",
        },
        // Borders
        border: {
          DEFAULT: "#1E2840",
          glow: "#2A3F6E",
          subtle: "#151C2E",
        },
        // Text
        text: {
          primary: "#E8EDF5",
          secondary: "#8899B4",
          tertiary: "#4A5568",
          muted: "#2D3748",
        },
        // Trust blue (primary brand)
        trust: {
          400: "#3B82F6",
          500: "#2563EB",
          600: "#1A56DB",
          700: "#1547C0",
          800: "#1239A0",
        },
        // Accent gradient endpoints
        accent: {
          teal: "#0EA5E9",
          indigo: "#6366F1",
          purple: "#8B5CF6",
        },
        // Risk semantic colors
        risk: {
          low: "#10B981",
          "low-bg": "#052E1C",
          "low-border": "#0A4F32",
          medium: "#F59E0B",
          "medium-bg": "#2D1A00",
          "medium-border": "#4D2E00",
          high: "#EF4444",
          "high-bg": "#2D0A0A",
          "high-border": "#5C1414",
          critical: "#DC2626",
          "critical-bg": "#1F0A0A",
          "critical-border": "#7F1D1D",
        },
      },
      fontFamily: {
        display: ["Syne", "system-ui", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Menlo", "monospace"],
        devanagari: ["Noto Sans Devanagari", "sans-serif"],
      },
      fontSize: {
        "display-2xl": ["6rem", { lineHeight: "1.05", letterSpacing: "-0.04em", fontWeight: "800" }],
        "display-xl": ["4.5rem", { lineHeight: "1.08", letterSpacing: "-0.03em", fontWeight: "700" }],
        "display-lg": ["3rem", { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "700" }],
        "heading-xl": ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.015em", fontWeight: "700" }],
        "heading-lg": ["1.75rem", { lineHeight: "1.25", letterSpacing: "-0.01em", fontWeight: "600" }],
        "heading-md": ["1.375rem", { lineHeight: "1.3", letterSpacing: "-0.005em", fontWeight: "600" }],
        "heading-sm": ["1.125rem", { lineHeight: "1.4", fontWeight: "600" }],
        "body-lg": ["1.125rem", { lineHeight: "1.7" }],
        "body-md": ["1rem", { lineHeight: "1.65" }],
        "body-sm": ["0.875rem", { lineHeight: "1.6" }],
        "mono-md": ["0.9375rem", { lineHeight: "1.7", fontFeatureSettings: '"liga" 0' }],
        "mono-sm": ["0.8125rem", { lineHeight: "1.6", fontFeatureSettings: '"liga" 0' }],
      },
      spacing: {
        "18": "4.5rem",
        "22": "5.5rem",
        "26": "6.5rem",
        "30": "7.5rem",
        "34": "8.5rem",
        "section": "7rem",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
      boxShadow: {
        "glow-trust": "0 0 20px rgba(37,99,235,0.25), 0 0 60px rgba(37,99,235,0.1)",
        "glow-trust-sm": "0 0 12px rgba(37,99,235,0.3)",
        "glow-accent": "0 0 24px rgba(14,165,233,0.2), 0 0 60px rgba(99,102,241,0.1)",
        "glow-risk-high": "0 0 20px rgba(239,68,68,0.3)",
        "glow-risk-medium": "0 0 20px rgba(245,158,11,0.3)",
        "glow-risk-low": "0 0 20px rgba(16,185,129,0.25)",
        "glass": "0 4px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
        "glass-lg": "0 8px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
        "card": "0 2px 16px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.04)",
      },
      backgroundImage: {
        "gradient-accent": "linear-gradient(135deg, #0EA5E9, #6366F1)",
        "gradient-trust": "linear-gradient(135deg, #1A56DB, #0EA5E9)",
        "gradient-hero": "radial-gradient(ellipse 80% 60% at 50% -20%, rgba(37,99,235,0.15) 0%, transparent 60%)",
        "gradient-card": "linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)",
        "noise": "url('/noise.png')",
      },
      animation: {
        "fade-up": "fadeUp 0.6s ease-out forwards",
        "fade-in": "fadeIn 0.4s ease-out forwards",
        "scan-line": "scanLine 2s linear infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "score-fill": "scoreFill 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "counter": "counter 1.5s ease-out forwards",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scanLine: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(37,99,235,0.25)" },
          "50%": { boxShadow: "0 0 40px rgba(37,99,235,0.5), 0 0 80px rgba(37,99,235,0.15)" },
        },
        scoreFill: {
          "0%": { strokeDashoffset: "314" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      backdropBlur: {
        "xs": "2px",
        "4xl": "80px",
      },
    },
  },
  plugins: [],
};

export default config;

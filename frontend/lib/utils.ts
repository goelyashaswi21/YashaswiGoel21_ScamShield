import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type RiskLevel = "low" | "medium" | "high" | "critical";

export function getRiskColor(level: RiskLevel) {
  const map = {
    low: {
      text: "text-risk-low",
      bg: "bg-risk-low-bg",
      border: "border-risk-low-border",
      glow: "shadow-glow-risk-low",
      hex: "#10B981",
    },
    medium: {
      text: "text-risk-medium",
      bg: "bg-risk-medium-bg",
      border: "border-risk-medium-border",
      glow: "shadow-glow-risk-medium",
      hex: "#F59E0B",
    },
    high: {
      text: "text-risk-high",
      bg: "bg-risk-high-bg",
      border: "border-risk-high-border",
      glow: "shadow-glow-risk-high",
      hex: "#EF4444",
    },
    critical: {
      text: "text-risk-critical",
      bg: "bg-risk-critical-bg",
      border: "border-risk-critical-border",
      glow: "shadow-glow-risk-high",
      hex: "#DC2626",
    },
  };
  return map[level];
}

export function getRiskLabel(level: RiskLevel): string {
  const map = {
    low: "Low Risk",
    medium: "Medium Risk",
    high: "High Risk",
    critical: "Critical — Confirmed Scam",
  };
  return map[level];
}

export function formatScore(score: number): string {
  return score.toString().padStart(2, "0");
}

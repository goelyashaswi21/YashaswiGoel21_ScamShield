"use client";

import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle, Info, Phone, ExternalLink } from "lucide-react";
import { RiskBadgeLarge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Heading, Body, Mono, Label } from "@/components/ui/Typography";
import { cn, type RiskLevel } from "@/lib/utils";
import { useTranslations } from "next-intl";

// ─── Types ───────────────────────────────────────────────────────────────
interface RedFlag {
  flag: string;
  excerpt: string;
  severity: "low" | "medium" | "high" | "critical";
}

interface AnalysisResult {
  risk_score: number;
  risk_level: RiskLevel;
  scam_type: string;
  scam_subtype: string;
  confidence: number;
  red_flags: RedFlag[];
  recommended_action: string;
  processing_time_ms: number;
}

// ─── Score Ring ────────────────────────────────────────────────────────────
function ScoreRing({ score, riskLevel }: { score: number; riskLevel: RiskLevel }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const count = useMotionValue(0);
  const rounded = useTransform(count, Math.round);

  useEffect(() => {
    const animation = animate(count, score, { duration: 1.4, ease: [0.34, 1.2, 0.64, 1], delay: 0.3 });
    return animation.stop;
  }, [score, count]);

  const strokeColor = {
    low: "#10B981",
    medium: "#F59E0B",
    high: "#EF4444",
    critical: "#DC2626",
  }[riskLevel];

  const glowColor = {
    low: "rgba(16,185,129,0.4)",
    medium: "rgba(245,158,11,0.4)",
    high: "rgba(239,68,68,0.4)",
    critical: "rgba(220,38,38,0.5)",
  }[riskLevel];

  return (
    <div className="relative w-36 h-36 mx-auto">
      <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
        {/* Track */}
        <circle
          cx="64" cy="64" r={radius}
          fill="none"
          strokeWidth="8"
          stroke="rgba(255,255,255,0.05)"
        />
        {/* Filter for glow */}
        <defs>
          <filter id="ringGlow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Progress */}
        <motion.circle
          cx="64" cy="64" r={radius}
          fill="none"
          strokeWidth="8"
          stroke={strokeColor}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference, stroke: "rgba(255,255,255,0.2)" }}
          animate={{ strokeDashoffset, stroke: strokeColor }}
          transition={{ 
            strokeDashoffset: { duration: 1.4, ease: [0.34, 1.2, 0.64, 1], delay: 0.3 },
            stroke: { duration: 0.3, delay: 1.6 } // Transition strictly when locking in
          }}
          filter="url(#ringGlow)"
          style={{ filter: `drop-shadow(0 0 8px ${glowColor})` }}
        />
      </svg>

      {/* Score number center */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.5, ease: [0.34, 1.4, 0.64, 1] }}
          className={cn(
            "font-display font-extrabold text-[2.5rem] leading-none",
            {
              "text-risk-low": riskLevel === "low",
              "text-risk-medium": riskLevel === "medium",
              "text-risk-high": riskLevel === "high",
              "text-risk-critical": riskLevel === "critical",
            }
          )}
        >
          <motion.span>{rounded}</motion.span>
        </motion.div>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="text-text-tertiary text-xs font-mono"
        >
          /100
        </motion.span>
      </div>
    </div>
  );
}

// ─── Red Flag Item ─────────────────────────────────────────────────────────
function RedFlagItem({ flag, index }: { flag: RedFlag; index: number }) {
  const severityIcon = {
    low: <Info className="w-4 h-4 text-risk-low flex-shrink-0 mt-0.5" />,
    medium: <AlertTriangle className="w-4 h-4 text-risk-medium flex-shrink-0 mt-0.5" />,
    high: <AlertTriangle className="w-4 h-4 text-risk-high flex-shrink-0 mt-0.5" />,
    critical: <AlertTriangle className="w-4 h-4 text-risk-critical flex-shrink-0 mt-0.5 animate-pulse" />,
  }[flag.severity];

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 1.8 + index * 0.1, ease: "easeOut" }}
      className="flex gap-3 py-3 border-b border-border last:border-0"
    >
      {severityIcon}
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-text-primary text-sm font-medium">{flag.flag}</span>
        <Mono size="sm" className="truncate text-text-secondary">
          &ldquo;{flag.excerpt}&rdquo;
        </Mono>
      </div>
    </motion.div>
  );
}

const formatScamType = (type: string) => {
  if (!type || type === "none_detected") return "No Scams Detected";
  return type
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

// ─── Main Panel ────────────────────────────────────────────────────────────
export function RiskScorePanel({ result }: { result: AnalysisResult }) {
  const t = useTranslations("analyze.results");

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Score + Level header */}
      <Card elevated className="text-center py-8 relative overflow-hidden">
        {/* Flash of light on completion */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ delay: 1.7, duration: 0.6, ease: "easeOut" }}
          className="absolute inset-0 border-[2px] border-trust-400 rounded-2xl pointer-events-none shadow-[inset_0_0_40px_rgba(42,126,242,0.5)] bg-trust-400/5"
        />

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Label className="mb-6 block">{t("risk_score_label")}</Label>
          <ScoreRing score={result.risk_score} riskLevel={result.risk_level} />

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.4 }}
            className="mt-6 flex flex-col items-center gap-4"
          >
            <motion.div
              initial={{ filter: "grayscale(100%)" }}
              animate={{ filter: "grayscale(0%)" }}
              transition={{ delay: 1.6, duration: 0.4 }}
            >
              <RiskBadgeLarge
                risk={result.risk_level}
                label={t(`risk_levels.${result.risk_level}`)}
              />
            </motion.div>

            {/* Scam type typewriter */}
            <TypewriterText
              text={`${result.scam_type === "none_detected" ? "No Scams Detected" : formatScamType(result.scam_type)}${result.scam_subtype ? ` · ${result.scam_subtype}` : ''}`}
              delay={1.9}
            />

            <Body size="sm" muted>
              {t("confidence_label")}: {Math.round(result.confidence * 100)}% · {t("analyzed_in")} {result.processing_time_ms}ms
            </Body>
          </motion.div>
        </motion.div>
      </Card>

      {/* Red flags */}
      {result.red_flags.length > 0 && (
        <Card hoverable>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.8 }}
          >
            <Heading size="sm" className="mb-1">
              {t("red_flags_header")}
            </Heading>
            <Body size="sm" muted className="mb-4">
              {t("indicators_identified", { count: result.red_flags.length })}
            </Body>
            <div>
              {result.red_flags.map((flag, i) => (
                <RedFlagItem key={i} flag={flag} index={i} />
              ))}
            </div>
          </motion.div>
        </Card>
      )}

      {/* Recommended action */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.2, duration: 0.5 }}
      >
        <Card hoverable className="border-trust-600/30 bg-trust-600/5">
          <div className="flex gap-3">
            <CheckCircle className="w-5 h-5 text-trust-400 flex-shrink-0 mt-0.5" />
            <div>
              <Heading size="sm" className="mb-2">{t("recommended_action_header")}</Heading>
              <Body size="sm">{result.recommended_action}</Body>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Help links */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4 }}
        className="flex flex-wrap gap-4"
      >
        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-trust-400 text-sm hover:text-trust-300 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />{t("file_report")}
        </a>
        <a
          href="tel:1930"
          className="flex items-center gap-2 text-trust-400 text-sm hover:text-trust-300 transition-colors"
        >
          <Phone className="w-4 h-4" />{t("helpline")}
        </a>
      </motion.div>
    </motion.div>
  );
}

// ─── Typewriter ────────────────────────────────────────────────────────────
function TypewriterText({ text, delay = 0 }: { text: string; delay?: number }) {
  const [displayed, setDisplayed] = useState("");
  const [started, setStarted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => setStarted(true), delay * 1000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(interval);
    }, 30);
    return () => clearInterval(interval);
  }, [started, text]);

  return (
    <Mono size="sm" className="text-text-secondary relative">
      {displayed}
      {displayed.length < text.length && (
        <span className="inline-block w-0.5 h-4 bg-trust-400 ml-0.5 animate-pulse align-middle" />
      )}
    </Mono>
  );
}

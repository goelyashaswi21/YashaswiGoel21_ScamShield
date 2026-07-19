"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, FileText, ChevronDown, AlertCircle } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading, Body, Label, Mono } from "@/components/ui/Typography";
import { RiskScorePanel } from "@/components/results/RiskScorePanel";
import { useTranslations, useLocale } from "next-intl";

const SAMPLE_TRANSCRIPT = `Caller: Hello, this is Sub-Inspector Suresh Kumar calling from the Mumbai CBI office. Is this Mr. Rahul Sharma?

Victim: Yes, speaking.

Caller: Mr. Sharma, your Aadhaar number 4523 2341 8876 has been linked to a suspicious bank account used in a money laundering case totaling ₹47 lakh. An arrest warrant has been issued against you.

Victim: What? I haven't done anything wrong.

Caller: Sir, you are now under digital arrest. Do not disconnect this call or leave your home. You must transfer ₹2,50,000 to this UPI ID to prove your innocence and avoid physical arrest. You have 2 hours.`;

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "hinglish", label: "Hinglish" },
];

type AnalysisResult = {
  risk_score: number;
  risk_level: "low" | "medium" | "high" | "critical";
  scam_type: string;
  scam_subtype: string;
  confidence: number;
  red_flags: Array<{ flag: string; excerpt: string; severity: "low" | "medium" | "high" | "critical" }>;
  recommended_action: string;
  processing_time_ms: number;
};

export default function AnalyzePage() {
  const t = useTranslations("analyze");
  const locale = useLocale();
  const [transcript, setTranscript] = useState("");
  const [language, setLanguage] = useState(locale);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState(t("loading.init"));
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const charCount = transcript.length;
  const MAX_CHARS = 5000;

  const handleAnalyze = async () => {
    if (!transcript.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setLoadingText(t("loading.init"));

    // Rotate loading text
    const phrases = t.raw("loading.phrases") as string[];
    let phraseIndex = 0;
    const loadingInterval = setInterval(() => {
      setLoadingText(phrases[phraseIndex]);
      phraseIndex = (phraseIndex + 1) % phrases.length;
    }, 1200);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiBase}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, language }),
      });

      if (!res.ok) {
        throw new Error("API call failed");
      }
      const data = await res.json();
      setResult(data);

      // Scroll to results
      setTimeout(() => {
        document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError("We couldn't complete this analysis right now — please try again in a moment.");
    } finally {
      clearInterval(loadingInterval);
      setLoading(false);
    }
  };

  const handleSample = () => {
    setTranscript(SAMPLE_TRANSCRIPT);
    // don't hardcode language override here so they can test in Hindi if they are in Hindi mode
  };

  return (
    <div className="min-h-screen bg-bg-base">
      <Navbar />
      <div className="hero-ambient fixed inset-0 pointer-events-none" />

      <div className="relative max-w-4xl mx-auto px-6 pt-32 pb-24">
        
        {/* Page header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <Label className="mb-3 block">{t("header.label")}</Label>
          <Heading size="xl" className="mb-3">{t("header.title")}</Heading>
          <Body muted>
            {t("header.description")}
          </Body>
        </motion.div>

        {/* Input card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
        >
          <Card className="mb-6 relative overflow-hidden transition-all duration-300">
            {/* Scanning line animation */}
            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ top: 0, opacity: 0 }}
                  animate={{ top: "100%", opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ top: { repeat: Infinity, duration: 1.5, ease: "linear" }, opacity: { duration: 0.2 } }}
                  className="absolute left-0 right-0 h-1 bg-trust-400 shadow-[0_0_20px_4px_rgba(37,99,235,0.7)] z-10 pointer-events-none"
                />
              )}
            </AnimatePresence>
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-text-tertiary" />
                <Label>{t("input.label")}</Label>
              </div>
              <button
                onClick={handleSample}
                className="text-xs text-trust-400 hover:text-trust-300 font-medium transition-colors underline underline-offset-2"
              >
                {t("input.load_sample")}
              </button>
            </div>

            {/* Textarea */}
            <motion.textarea
              whileFocus={{ scale: 1.01 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value.slice(0, MAX_CHARS))}
              placeholder={t("input.placeholder")}
              disabled={loading}
              className="w-full h-64 bg-bg-base/60 border border-border rounded-xl p-4 font-mono text-sm text-text-primary placeholder-text-tertiary resize-none focus:outline-none focus:border-border-glow focus:ring-1 focus:ring-trust-600/30 transition-shadow disabled:opacity-50"
              spellCheck={false}
            />

            {/* Footer row */}
            <div className="flex items-center justify-between mt-3">
              <div className="flex flex-col gap-1">
                <Mono size="sm" className={charCount > MAX_CHARS * 0.9 ? "text-risk-medium" : ""}>
                  {charCount.toLocaleString()}/{MAX_CHARS.toLocaleString()} {t("input.characters")}
                </Mono>
                {charCount >= MAX_CHARS && (
                  <span className="text-xs text-risk-medium">{t("input.limit_reached")}</span>
                )}
              </div>

              {/* Language selector */}
              <div className="flex items-center gap-2">
                <Label>{t("input.language")}</Label>
                <div className="relative">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="appearance-none bg-bg-elevated border border-border text-text-primary text-sm rounded-lg px-3 pr-8 py-1.5 focus:outline-none focus:border-border-glow cursor-pointer"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-tertiary pointer-events-none" />
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Error state */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6"
            >
              <Card className="border-risk-high-border bg-risk-high-bg">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-risk-high flex-shrink-0 mt-0.5" />
                  <Body size="sm" className="text-risk-high">{error}</Body>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Analyze button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex flex-col items-center gap-3 mb-12"
        >
          <Button
            variant="primary"
            size="xl"
            onClick={handleAnalyze}
            loading={loading}
            disabled={!transcript.trim() || loading}
            className="shadow-glow-trust hover:shadow-glow-trust min-w-52"
          >
            <Shield className="w-5 h-5" />
            {t("actions.analyze_btn")}
          </Button>

          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs text-text-tertiary font-mono"
              >
                {loadingText}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Divider */}
        {result && <hr className="divider mb-12" />}

        {/* Results section */}
        <AnimatePresence>
          {result && (
            <section id="results-section">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-6"
              >
                <Label className="mb-2 block">{t("results.label")}</Label>
                <Heading size="lg">{t("results.title")}</Heading>
              </motion.div>
              <RiskScorePanel result={result} />
            </section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

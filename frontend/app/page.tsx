"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Shield, AlertCircle, Smartphone, ArrowRight, TrendingUp, Users, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Display, Heading, Body, Label, Mono } from "@/components/ui/Typography";
import { Badge } from "@/components/ui/Badge";
import Navbar from "@/components/layout/Navbar";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function HomePage() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const t = useTranslations("landing");
  const tCommon = useTranslations("common");

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Safe accessors for translation keys used in stats — avoid crashes if a key is missing
  const getString = (key: string, fallback = "") => (t.has ? (t.has(key) ? t(key) : fallback) : fallback);
  const getNumber = (key: string, fallback = 0) => {
    const val = getString(key, String(fallback));
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };

  const STATS = [
    {
      value: getNumber("stats.fraud_loss_value", 0),
      suffix: getString("stats.fraud_loss_suffix", ""),
      label: getString("stats.fraud_loss_label", ""),
      prefix: getString("stats.fraud_loss_prefix", ""),
    },
    {
      value: getNumber("stats.cases_filed_value", 0),
      suffix: getString("stats.cases_filed_suffix", ""),
      label: getString("stats.cases_filed_label", ""),
      prefix: "",
    },
    {
      value: getNumber("stats.unaware_value", 0),
      suffix: getString("stats.unaware_suffix", ""),
      label: getString("stats.unaware_label", ""),
      prefix: "",
    },
  ];

  const SCAM_TYPES = [
    {
      icon: Shield,
      title: t("problem.digital_arrest_title"),
      description: t("problem.digital_arrest_desc"),
      badge: "high" as const,
    },
    {
      icon: Smartphone,
      title: t("problem.upi_title"),
      description: t("problem.upi_desc"),
      badge: "medium" as const,
    },
    {
      icon: AlertCircle,
      title: t("problem.sms_title"),
      description: t("problem.sms_desc"),
      badge: "medium" as const,
    },
  ];

  const STEPS = [
    { number: "01", title: t("how_it_works.step1_title"), body: t("how_it_works.step1_body") },
    { number: "02", title: t("how_it_works.step2_title"), body: t("how_it_works.step2_body") },
    { number: "03", title: t("how_it_works.step3_title"), body: t("how_it_works.step3_body") },
  ];

  return (
    <div className="min-h-screen bg-bg-base relative overflow-hidden">
      <Navbar />

      {/* Hero ambient glow */}
      <div className="hero-ambient fixed inset-0 pointer-events-none" />
      
      {/* Interactive mouse glow (desktop only) */}
      <motion.div
        className="pointer-events-none fixed inset-0 z-0 hidden md:block opacity-[0.08]"
        animate={{
          background: `radial-gradient(800px circle at ${mousePos.x}px ${mousePos.y}px, var(--color-trust-500), transparent 70%)`,
        }}
        transition={{ type: "tween", ease: "backOut", duration: 0.2 }}
      />

      {/* ── HERO ── */}
      <section className="relative pt-32 pb-24 px-6">
        <div className="max-w-5xl mx-auto text-center">

          {/* Pre-headline badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 glass border border-trust-600/30 rounded-full px-4 py-2 mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-trust-400 animate-pulse" />
            <span className="text-sm text-text-secondary font-medium">
              {t("hero.badge")}
            </span>
          </motion.div>

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.1 }}
          >
            <Display size="2xl" className="mb-6">
              {t("hero.headline_pt1")}
              <span className="gradient-text">{t("hero.headline_highlight")}</span>
              <br className="hidden md:block" />
              {t("hero.headline_pt2")}
            </Display>
          </motion.div>

          {/* Subheadline */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.2 }}
          >
            <Body
              size="lg"
              muted
              className="max-w-2xl mx-auto mb-10"
            >
              {t("hero.subheadline")}
            </Body>
          </motion.div>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Button variant="primary" size="xl" asChild>
              <Link href="/analyze">
                <Shield className="w-5 h-5" />
                {t("hero.cta_analyze")}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <Button variant="secondary" size="xl" asChild>
              <Link href="/about">
                {t("hero.cta_impact")}
              </Link>
            </Button>
          </motion.div>

          {/* Scroll cue */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.6 }}
            className="mt-16 flex flex-col items-center gap-2"
          >
            <Body size="sm" muted>{t("hero.scroll_cue")}</Body>
            <ChevronDown className="w-5 h-5 text-text-tertiary animate-bounce" />
          </motion.div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="py-16 px-6 border-y border-border">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-border">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                className="bg-bg-base p-10 flex flex-col gap-3"
              >
                <div className="font-display font-extrabold text-[3rem] leading-none tracking-tight gradient-text-trust flex items-baseline gap-1">
                  <span className="text-2xl">{stat.prefix}</span>
                  <AnimatedCounter value={stat.value} />
                  <span>{stat.suffix}</span>
                </div>
                <Body size="sm" muted className="max-w-[220px]">{stat.label}</Body>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PROBLEM / SCAM TYPES ── */}
      <section className="py-section px-6" id="scam-types">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12"
          >
            <Label className="mb-3 block">{t("problem.label")}</Label>
            <Heading size="xl">
              {t("problem.heading").split('. ')[0]}.<br />
              {t("problem.heading").split('. ')[1]}.
            </Heading>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SCAM_TYPES.map((scam, i) => (
              <motion.div
                key={scam.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              >
                <Card hoverable className="h-full flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-xl bg-trust-600/15 border border-trust-600/25 flex items-center justify-center">
                      <scam.icon className="w-5 h-5 text-trust-400" />
                    </div>
                    <Badge risk={scam.badge} />
                  </div>
                  <Heading size="sm">{scam.title}</Heading>
                  <Body size="sm" muted className="flex-1">{scam.description}</Body>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-section px-6 border-t border-border" id="how-it-works">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <Label className="mb-3 block">{t("how_it_works.label")}</Label>
            <Heading size="xl">
              {t("how_it_works.heading").split(',')[0]}<br />
              {t("how_it_works.heading").split(',')[1]}
            </Heading>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                className="flex flex-col gap-4"
              >
                <Mono className="text-trust-400 text-lg font-semibold">{step.number}</Mono>
                <Heading size="md">{step.title}</Heading>
                <Body size="sm" muted>{step.body}</Body>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA STRIP ── */}
      <section className="py-section px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Card glow hoverable className="text-center py-16 px-8 relative overflow-hidden group">
              <div className="max-w-2xl mx-auto">
                <TrendingUp className="w-12 h-12 text-trust-400 mx-auto mb-6" />
                <Display size="md" className="mb-4">
                  {t("cta_strip.headline").split('?')[0]}?<br />
                  {t("cta_strip.headline").split('?')[1]}
                </Display>
                <Body size="md" muted className="mb-8">
                  {t("cta_strip.body")}
                </Body>
                <Button variant="primary-gradient" size="xl" asChild>
                  <Link href="/analyze">
                    <Shield className="w-5 h-5" />
                    {t("cta_strip.button")}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-trust-400" />
            <Body size="sm" muted>{tCommon("footer.tagline")}</Body>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-text-tertiary" />
            <Body size="sm" muted>
              {tCommon("footer.report_scams")} <span className="text-trust-400 font-medium">cybercrime.gov.in</span> · {tCommon("footer.helpline")} <span className="text-trust-400 font-medium">1930</span>
            </Body>
          </div>
        </div>
      </footer>
    </div>
  );
}

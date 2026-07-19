"use client";

import { motion } from "framer-motion";
import { Shield, TrendingUp, Users, FileWarning, ExternalLink } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { Card } from "@/components/ui/Card";
import { Display, Heading, Body, Label, Mono } from "@/components/ui/Typography";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { useTranslations } from "next-intl";

const SOURCES = [
  { name: "Ministry of Home Affairs — Annual Report 2023-24", href: "https://www.mha.gov.in" },
  { name: "NCRB Crime in India Statistics 2023", href: "https://ncrb.gov.in" },
  { name: "CERT-In Cyber Threat Outlook 2023", href: "https://www.cert-in.org.in" },
  { name: "cybercrime.gov.in National Reporting Portal", href: "https://cybercrime.gov.in" },
];

export default function AboutPage() {
  const t = useTranslations("about");

  const IMPACT_STATS = [
    {
      icon: TrendingUp,
      prefix: "₹",
      value: 10000,
      suffix: " Cr+",
      label: t("stats.financial"),
      source: "Ministry of Home Affairs",
    },
    {
      icon: Users,
      prefix: "",
      value: 700000,
      suffix: "+",
      label: t("stats.cases"),
      source: "NCRB Annual Report",
    },
    {
      icon: FileWarning,
      prefix: "",
      value: 45,
      suffix: "%",
      label: t("stats.victims"),
      source: "CERT-In Report 2023",
    },
    {
      icon: Shield,
      prefix: "",
      value: 1930,
      suffix: "",
      label: t("stats.helpline"),
      source: "Govt of India",
    },
  ];

  const SCAM_TIMELINE = [
    { year: "2021", amount: "₹5,200 Cr", cases: t("timeline.cases_2021") },
    { year: "2022", amount: "₹7,400 Cr", cases: t("timeline.cases_2022") },
    { year: "2023", amount: "₹10,000 Cr+", cases: t("timeline.cases_2023") },
  ];

  return (
    <div className="min-h-screen bg-bg-base">
      <Navbar />
      <div className="hero-ambient fixed inset-0 pointer-events-none" />

      <div className="relative max-w-5xl mx-auto px-6 pt-32 pb-24">
        
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-16"
        >
          <Label className="mb-3 block">{t("crisis_label")}</Label>
          <Display size="xl" className="mb-4">
            {t("crisis_headline_pt1")}{" "}
            <span className="gradient-text">{t("crisis_headline_pt2")}</span>
          </Display>
          <Body size="lg" muted className="max-w-2xl">
            {t("crisis_body")}
          </Body>
        </motion.div>

        {/* Stats grid */}
        <section className="mb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {IMPACT_STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              >
                <Card className="flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-xl bg-trust-600/10 border border-trust-600/20 flex items-center justify-center">
                    <stat.icon className="w-5 h-5 text-trust-400" />
                  </div>
                  <div className="font-display font-extrabold text-[2.5rem] leading-none gradient-text-trust flex items-baseline">
                    <span className="text-xl mr-0.5">{stat.prefix}</span>
                    <AnimatedCounter value={stat.value} />
                    <span>{stat.suffix}</span>
                  </div>
                  <Body size="sm">{stat.label}</Body>
                  <Mono size="sm" className="text-text-tertiary">Source: {stat.source}</Mono>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Growth timeline */}
        <section className="mb-16">
          <Label className="mb-6 block">{t("growth_label")}</Label>
          <Heading size="lg" className="mb-8">{t("growth_headline")}</Heading>
          <div className="grid grid-cols-3 gap-px bg-border rounded-2xl overflow-hidden">
            {SCAM_TIMELINE.map((item, i) => (
              <motion.div
                key={item.year}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2 }}
                className="bg-bg-surface p-8 flex flex-col gap-2"
              >
                <Mono className="text-text-tertiary text-lg font-semibold">{item.year}</Mono>
                <Heading size="lg" className="gradient-text-trust">{item.amount}</Heading>
                <Body size="sm" muted>{item.cases}</Body>
              </motion.div>
            ))}
          </div>
        </section>

        {/* What we built */}
        <section className="mb-16">
          <Label className="mb-4 block">{t("response_label")}</Label>
          <Heading size="xl" className="mb-6">
            {t("response_headline_pt1")}<br />{t("response_headline_pt2")}
          </Heading>
          <Body size="lg" muted className="max-w-2xl mb-8">
            {t("response_body")}
          </Body>
          <Button variant="primary" size="lg" asChild>
            <Link href="/analyze">
              <Shield className="w-5 h-5" /> {t("cta_button")}
            </Link>
          </Button>
        </section>

        {/* Sources */}
        <section>
          <Label className="mb-4 block">{t("sources_label")}</Label>
          <div className="space-y-2">
            {SOURCES.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-text-secondary text-sm hover:text-trust-400 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                {s.name}
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

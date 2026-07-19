"use client";

import { useTranslations } from "next-intl";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  AlertTriangle,
  Activity,
  Target,
  FileText,
  ChevronDown,
  ChevronUp,
  Download,
  Radio,
  MapPin,
  Phone,
  Link2,
  Eye,
  TrendingUp,
  Fingerprint,
  Clock,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { cn, getRiskColor, type RiskLevel } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────────────────────

interface LinkedIdentifier {
  type: string;
  value: string;
}

interface RedFlagEvidence {
  flag: string;
  excerpt: string;
  severity: string;
  reasoning: string;
}

interface ChainOfCustodyEntry {
  timestamp: string;
  action: string;
  module: string;
  detail: string;
}

interface GeoLocation {
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  country: string;
}

interface Case {
  case_id: string;
  timestamp: string;
  source_module: string;
  raw_input_reference: string;
  risk_score: number;
  risk_level: RiskLevel;
  threat_type: string;
  threat_subtype: string;
  confidence: number;
  linked_identifiers: LinkedIdentifier[];
  geolocation?: GeoLocation;
  red_flags: RedFlagEvidence[];
  recommended_action: string;
  chain_of_custody: ChainOfCustodyEntry[];
  campaign_id?: string;
}

interface Campaign {
  campaign_id: string;
  created_at: string;
  updated_at: string;
  title: string;
  description: string;
  case_ids: string[];
  shared_identifiers: LinkedIdentifier[];
  peak_risk_score: number;
  peak_risk_level: RiskLevel;
  threat_types: string[];
  total_cases: number;
  geographic_spread: string[];
}

interface DashboardStats {
  total_cases: number;
  cases_today: number;
  active_campaigns: number;
  avg_confidence: number;
  critical_cases: number;
  high_risk_cases: number;
}

// ─── API Base ───────────────────────────────────────────────────────────────

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ─── Helper Components ──────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  accent = "trust",
  delay = 0,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  accent?: "trust" | "red" | "amber" | "green";
  delay?: number;
}) {
  const accentMap = {
    trust: "from-trust-500/20 to-accent-teal/10 border-trust-500/30",
    red: "from-risk-critical/20 to-risk-high/10 border-risk-high/30",
    amber: "from-risk-medium/20 to-risk-medium/10 border-risk-medium/30",
    green: "from-risk-low/20 to-risk-low/10 border-risk-low/30",
  };

  const iconColor = {
    trust: "text-trust-400",
    red: "text-risk-critical",
    amber: "text-risk-medium",
    green: "text-risk-low",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className={cn(
        "glass rounded-xl p-5 border bg-gradient-to-br",
        accentMap[accent]
      )}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-lg bg-bg-elevated/80 flex items-center justify-center">
          <Icon className={cn("w-4.5 h-4.5", iconColor[accent])} />
        </div>
        <span className="text-body-sm text-text-secondary font-medium">
          {label}
        </span>
      </div>
      <p className="text-display-lg font-display font-bold text-text-primary tracking-tight leading-none">
        {value}
      </p>
    </motion.div>
  );
}

function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const colors = getRiskColor(level);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border",
        colors.bg,
        colors.border,
        colors.text
      )}
    >
      <span
        className="w-1.5 h-1.5 rounded-full animate-pulse"
        style={{ backgroundColor: colors.hex }}
      />
      {level.toUpperCase()}
      {score !== undefined && (
        <span className="opacity-80 font-mono">{score}</span>
      )}
    </span>
  );
}

function IdentifierTag({ id }: { id: LinkedIdentifier }) {
  const iconMap: Record<string, React.ElementType> = {
    phone: Phone,
    upi_id: Target,
    email: Link2,
    ip_address: Activity,
    device_fingerprint: Fingerprint,
  };
  const Icon = iconMap[id.type] || Link2;

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-bg-elevated/60 border border-border text-xs text-text-secondary font-mono">
      <Icon className="w-3 h-3 text-trust-400" />
      {id.value}
    </span>
  );
}

// ─── Case Row ───────────────────────────────────────────────────────────────

function CaseRow({
  case_: caseItem,
  onDownload,
  isDownloading,
}: {
  case_: Case;
  onDownload: (id: string) => void;
  isDownloading: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const t = useTranslations("dashboard");
  const colors = getRiskColor(caseItem.risk_level);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={cn(
        "glass rounded-xl border transition-all duration-300",
        expanded ? "border-trust-500/40 shadow-glow-trust-sm" : "border-border hover:border-border-glow"
      )}
    >
      {/* Main row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-4 text-left cursor-pointer"
        id={`case-row-${caseItem.case_id}`}
      >
        {/* Risk indicator bar */}
        <div
          className="w-1 h-12 rounded-full flex-shrink-0"
          style={{ backgroundColor: colors.hex }}
        />

        {/* Case info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-body-sm text-text-primary font-semibold">
              {caseItem.case_id}
            </span>
            <RiskBadge level={caseItem.risk_level} score={caseItem.risk_score} />
            {caseItem.campaign_id && (
              <span className="px-2 py-0.5 rounded-md bg-accent-indigo/20 border border-accent-indigo/30 text-xs text-accent-indigo font-medium">
                Campaign Linked
              </span>
            )}
          </div>
          <p className="text-body-sm text-text-secondary truncate">
            {caseItem.threat_type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            {caseItem.threat_subtype && ` — ${caseItem.threat_subtype}`}
          </p>
        </div>

        {/* Module & time */}
        <div className="hidden md:flex flex-col items-end gap-1 flex-shrink-0">
          <span className="text-xs text-text-secondary font-mono">
            {caseItem.source_module.replace(/_/g, " ")}
          </span>
          <span className="text-xs text-text-tertiary flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(caseItem.timestamp).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>

        {/* Geolocation */}
        {caseItem.geolocation?.city && (
          <span className="hidden lg:flex items-center gap-1 text-xs text-text-secondary flex-shrink-0">
            <MapPin className="w-3 h-3 text-trust-400" />
            {caseItem.geolocation.city}
          </span>
        )}

        {/* Expand icon */}
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-text-secondary flex-shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-text-secondary flex-shrink-0" />
        )}
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-border/50 pt-4 space-y-4">
              {/* Confidence */}
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-xs text-text-tertiary uppercase tracking-wider">
                    {t("cards.confidence")}
                  </span>
                  <p className="text-heading-sm text-text-primary font-mono">
                    {(caseItem.confidence * 100).toFixed(0)}%
                  </p>
                </div>
                <div className="flex-1 h-2 bg-bg-elevated rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${caseItem.confidence * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-trust-500 to-accent-teal"
                  />
                </div>
              </div>

              {/* Linked Identifiers */}
              {caseItem.linked_identifiers.length > 0 && (
                <div>
                  <span className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">
                    Linked Identifiers
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {caseItem.linked_identifiers.map((id, i) => (
                      <IdentifierTag key={i} id={id} />
                    ))}
                  </div>
                </div>
              )}

              {/* Red Flags */}
              {caseItem.red_flags.length > 0 && (
                <div>
                  <span className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">
                    {t("cards.red_flags")} ({caseItem.red_flags.length} flags)
                  </span>
                  <div className="space-y-2">
                    {caseItem.red_flags.map((rf, i) => {
                      const rfColors = getRiskColor(
                        rf.severity as RiskLevel
                      );
                      return (
                        <div
                          key={i}
                          className={cn(
                            "p-3 rounded-lg border bg-bg-elevated/50",
                            rfColors.border
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangle
                              className="w-3.5 h-3.5 mt-0.5 flex-shrink-0"
                              style={{ color: rfColors.hex }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-body-sm text-text-primary font-medium">
                                {rf.flag}
                              </p>
                              <p className="text-xs text-text-secondary mt-1 italic">
                                &quot;{rf.excerpt}&quot;
                              </p>
                              {rf.reasoning && (
                                <p className="text-xs text-text-tertiary mt-1">
                                  <span className="text-trust-400 font-medium">
                                    {t("cards.generated_via")}
                                  </span>{" "}
                                  {rf.reasoning}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chain of Custody */}
              {caseItem.chain_of_custody.length > 0 && (
                <div>
                  <span className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">
                    {t("cards.chain_of_custody")}
                  </span>
                  <div className="space-y-1">
                    {caseItem.chain_of_custody.map((entry, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 text-xs py-1.5"
                      >
                        <span className="font-mono text-text-tertiary w-32 flex-shrink-0">
                          {entry.timestamp.slice(11, 19)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-trust-500/15 text-trust-400 font-semibold uppercase text-[10px] w-24 text-center flex-shrink-0">
                          {entry.action}
                        </span>
                        <span className="text-text-secondary truncate">
                          {entry.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Action */}
              <div className="p-3 rounded-lg bg-risk-medium-bg border border-risk-medium-border">
                <p className="text-body-sm text-risk-medium font-medium mb-1">
                  ⚠ {t("cards.recommendation")}
                </p>
                <p className="text-body-sm text-text-secondary">
                  {caseItem.recommended_action}
                </p>
              </div>

              {/* Download PDF */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDownload(caseItem.case_id);
                }}
                disabled={isDownloading}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all",
                  "bg-gradient-to-r from-trust-500 to-accent-teal text-white",
                  "hover:shadow-glow-trust hover:scale-[1.02]",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "cursor-pointer"
                )}
                id={`download-case-${caseItem.case_id}`}
              >
                <Download className="w-4 h-4" />
                {isDownloading
                  ? t("cards.generating")
                  : t("cards.download_case")}
              </button>

              {/* Legal note */}
              <p className="text-[10px] text-text-tertiary italic leading-relaxed">
                ⓘ All flags above are AI-generated investigative leads, not
                final legal determinations. Human verification is required
                before any enforcement action.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Campaign Card ──────────────────────────────────────────────────────────

function CampaignCard({
  campaign,
  onDownload,
  isDownloading,
}: {
  campaign: Campaign;
  onDownload: (id: string) => void;
  isDownloading: boolean;
}) {
  const t = useTranslations("dashboard");
  const colors = getRiskColor(campaign.peak_risk_level);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-elevated rounded-xl p-5 border border-accent-indigo/30 hover:border-accent-indigo/50 transition-all"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-4 h-4 text-accent-indigo" />
            <span className="font-mono text-xs text-text-secondary">
              {campaign.campaign_id}
            </span>
          </div>
          <h3 className="text-heading-sm text-text-primary">
            {campaign.title}
          </h3>
        </div>
        <RiskBadge
          level={campaign.peak_risk_level}
          score={campaign.peak_risk_score}
        />
      </div>

      <p className="text-body-sm text-text-secondary mb-4">
        {campaign.description}
      </p>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-2 rounded-lg bg-bg-elevated/50">
          <p className="text-heading-md text-text-primary font-display font-bold">
            {campaign.total_cases}
          </p>
          <p className="text-[10px] text-text-tertiary uppercase tracking-wider">
            Cases
          </p>
        </div>
        <div className="text-center p-2 rounded-lg bg-bg-elevated/50">
          <p className="text-heading-md text-text-primary font-display font-bold">
            {campaign.threat_types.length}
          </p>
          <p className="text-[10px] text-text-tertiary uppercase tracking-wider">
            {t("cards.threat_types")}
          </p>
        </div>
        <div className="text-center p-2 rounded-lg bg-bg-elevated/50">
          <p className="text-heading-md text-text-primary font-display font-bold">
            {campaign.geographic_spread.length}
          </p>
          <p className="text-[10px] text-text-tertiary uppercase tracking-wider">
            {t("cards.cities")}
          </p>
        </div>
      </div>

      {/* Shared Identifiers */}
      {campaign.shared_identifiers.length > 0 && (
        <div className="mb-4">
          <span className="text-[10px] text-text-tertiary uppercase tracking-wider mb-1.5 block">
            {t("cards.shared_identifiers")}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {campaign.shared_identifiers.map((id, i) => (
              <IdentifierTag key={i} id={id} />
            ))}
          </div>
        </div>
      )}

      {/* Geographic spread */}
      {campaign.geographic_spread.length > 0 && (
        <div className="mb-4 flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-trust-400" />
          <span className="text-xs text-text-secondary">
            {campaign.geographic_spread.join(" → ")}
          </span>
        </div>
      )}

      {/* Generate Report */}
      <button
        onClick={() => onDownload(campaign.campaign_id)}
        disabled={isDownloading}
        className={cn(
          "w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all cursor-pointer",
          "bg-gradient-to-r from-accent-indigo to-accent-purple text-white",
          "hover:shadow-glow-accent hover:scale-[1.01]",
          "disabled:opacity-50 disabled:cursor-not-allowed"
        )}
        id={`download-campaign-${campaign.campaign_id}`}
      >
        <FileText className="w-4 h-4" />
        {isDownloading ? t("cards.generating") : t("cards.download_campaign")}
      </button>
    </motion.div>
  );
}

// ─── Main Dashboard ─────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [cases, setCases] = useState<Case[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingCase, setDownloadingCase] = useState<string | null>(null);
  const [downloadingCampaign, setDownloadingCampaign] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"cases" | "campaigns">("cases");
  const t = useTranslations("dashboard");

  const fetchData = useCallback(async () => {
    try {
      const [casesRes, campaignsRes] = await Promise.all([
        fetch(`${API_URL}/intelligence/cases`),
        fetch(`${API_URL}/intelligence/campaigns`),
      ]);

      if (casesRes.ok) {
        const cData = await casesRes.json();
        setCases(cData.cases);
        setStats(cData.stats);
      }
      if (campaignsRes.ok) {
        const campData = await campaignsRes.json();
        setCampaigns(campData.campaigns);
      }
    } catch (err) {
      console.error("Failed to fetch intelligence data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 30s for live feel
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const downloadCaseReport = async (caseId: string) => {
    setDownloadingCase(caseId);
    try {
      const res = await fetch(
        `${API_URL}/intelligence/cases/${caseId}/report`
      );
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ScamShield_Case_${caseId}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Failed to download report:", err);
    } finally {
      setDownloadingCase(null);
    }
  };

  const downloadCampaignReport = async (campaignId: string) => {
    setDownloadingCampaign(campaignId);
    try {
      const res = await fetch(
        `${API_URL}/intelligence/campaigns/${campaignId}/report`
      );
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ScamShield_Campaign_${campaignId}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Failed to download campaign report:", err);
    } finally {
      setDownloadingCampaign(null);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-16 px-4 md:px-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-trust-500 to-accent-indigo flex items-center justify-center shadow-glow-trust">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-heading-xl text-text-primary font-display">
                  {t("header.title")}
                </h1>
                <p className="text-body-sm text-text-secondary">
                  {t("header.subtitle")}
                </p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-risk-low animate-pulse" />
                <span className="text-xs text-risk-low font-medium">{t("header.live")}</span>
              </div>
            </div>
          </motion.div>

          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
              <StatCard
                icon={Eye}
                label={t("stats.total_cases")}
                value={stats.total_cases}
                accent="trust"
                delay={0}
              />
              <StatCard
                icon={Radio}
                label={t("stats.cases_today")}
                value={stats.cases_today}
                accent="trust"
                delay={0.05}
              />
              <StatCard
                icon={Target}
                label={t("stats.campaigns")}
                value={stats.active_campaigns}
                accent="amber"
                delay={0.1}
              />
              <StatCard
                icon={TrendingUp}
                label={t("stats.avg_confidence")}
                value={`${(stats.avg_confidence * 100).toFixed(0)}%`}
                accent="green"
                delay={0.15}
              />
              <StatCard
                icon={AlertTriangle}
                label={t("stats.critical")}
                value={stats.critical_cases}
                accent="red"
                delay={0.2}
              />
              <StatCard
                icon={Activity}
                label={t("stats.high_risk")}
                value={stats.high_risk_cases}
                accent="amber"
                delay={0.25}
              />
            </div>
          )}

          {/* Tab Switcher */}
          <div className="flex items-center gap-1 mb-6 p-1 glass rounded-xl w-fit">
            {(
              [
                { key: "cases", label: t("tabs.live_feed"), icon: Radio },
                {
                  key: "campaigns",
                  label: t("tabs.active_campaigns", { count: campaigns.length }),
                  icon: Target,
                },
              ] as const
            ).map(({ key, label, icon: TabIcon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer",
                  activeTab === key
                    ? "bg-trust-500/20 text-trust-400 border border-trust-500/30"
                    : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated/50"
                )}
                id={`tab-${key}`}
              >
                <TabIcon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-trust-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-text-secondary">
                  {t("states.loading")}
                </span>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === "cases" ? (
                <motion.div
                  key="cases"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-3"
                >
                  {cases.map((c) => (
                    <CaseRow
                      key={c.case_id}
                      case_={c}
                      onDownload={downloadCaseReport}
                      isDownloading={downloadingCase === c.case_id}
                    />
                  ))}
                  {cases.length === 0 && (
                    <div className="glass rounded-xl p-12 text-center">
                      <Shield className="w-12 h-12 text-text-tertiary mx-auto mb-4" />
                      <p className="text-text-secondary">
                        {t("states.no_cases")}
                      </p>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="campaigns"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid md:grid-cols-2 gap-4"
                >
                  {campaigns.map((camp) => (
                    <CampaignCard
                      key={camp.campaign_id}
                      campaign={camp}
                      onDownload={downloadCampaignReport}
                      isDownloading={
                        downloadingCampaign === camp.campaign_id
                      }
                    />
                  ))}
                  {campaigns.length === 0 && (
                    <div className="glass rounded-xl p-12 text-center md:col-span-2">
                      <Target className="w-12 h-12 text-text-tertiary mx-auto mb-4" />
                      <p className="text-text-secondary">
                        {t("states.no_campaigns")}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </main>
    </>
  );
}

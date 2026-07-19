"use client";

import { Button } from "@/components/ui/Button";
import { Badge, RiskBadgeLarge } from "@/components/ui/Badge";
import { Card, GlassPanel } from "@/components/ui/Card";
import { Display, Heading, Body, Mono, Label } from "@/components/ui/Typography";
import { Shield, AlertTriangle, Search, ExternalLink } from "lucide-react";

export default function StyleGuidePage() {
  return (
    <div className="min-h-screen bg-bg-base pt-16 pb-32">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Header */}
        <div className="pt-16 pb-12 border-b border-border">
          <Label>ScamShield Design System</Label>
          <Display size="lg" className="mt-3 mb-4">Style Guide</Display>
          <Body muted>All visual primitives in one place. This route is for internal review only.</Body>
        </div>

        {/* ── Colors ── */}
        <section className="py-12 border-b border-border">
          <Heading size="lg" className="mb-8">Color System</Heading>
          
          <div className="space-y-6">
            <div>
              <Label className="mb-3 block">Base Surfaces</Label>
              <div className="flex gap-3 flex-wrap">
                {[
                  { name: "bg-base", hex: "#0A0D12", cls: "bg-[#0A0D12] border border-border" },
                  { name: "bg-surface", hex: "#111620", cls: "bg-[#111620]" },
                  { name: "bg-elevated", hex: "#1A2030", cls: "bg-[#1A2030]" },
                ].map((c) => (
                  <div key={c.name} className="flex flex-col gap-2">
                    <div className={`w-24 h-16 rounded-xl ${c.cls}`} />
                    <Mono size="sm">{c.name}</Mono>
                    <Mono size="sm" className="text-text-tertiary">{c.hex}</Mono>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label className="mb-3 block">Trust Blue (Primary)</Label>
              <div className="flex gap-3 flex-wrap">
                {[
                  { name: "trust-400", cls: "bg-trust-400" },
                  { name: "trust-500", cls: "bg-trust-500" },
                  { name: "trust-600", cls: "bg-trust-600" },
                  { name: "trust-700", cls: "bg-trust-700" },
                ].map((c) => (
                  <div key={c.name} className="flex flex-col gap-2">
                    <div className={`w-24 h-16 rounded-xl ${c.cls}`} />
                    <Mono size="sm">{c.name}</Mono>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label className="mb-3 block">Risk Semantic Colors</Label>
              <div className="flex gap-3 flex-wrap">
                {[
                  { name: "risk-low", cls: "bg-risk-low" },
                  { name: "risk-medium", cls: "bg-risk-medium" },
                  { name: "risk-high", cls: "bg-risk-high" },
                  { name: "risk-critical", cls: "bg-risk-critical" },
                ].map((c) => (
                  <div key={c.name} className="flex flex-col gap-2">
                    <div className={`w-24 h-16 rounded-xl ${c.cls}`} />
                    <Mono size="sm">{c.name}</Mono>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label className="mb-3 block">Accent Gradient</Label>
              <div className="flex gap-3 flex-wrap">
                <div className="flex flex-col gap-2">
                  <div className="w-48 h-16 rounded-xl bg-gradient-accent" />
                  <Mono size="sm">#0EA5E9 → #6366F1</Mono>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="w-48 h-16 rounded-xl bg-gradient-trust" />
                  <Mono size="sm">#1A56DB → #0EA5E9</Mono>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Typography ── */}
        <section className="py-12 border-b border-border">
          <Heading size="lg" className="mb-8">Typography</Heading>
          <div className="space-y-8">
            <Display size="2xl" className="gradient-text">Display 2XL · Syne 800</Display>
            <Display size="xl">Display XL · Syne 700</Display>
            <Display size="lg">Display LG · Syne 700</Display>
            <Display size="md">Display MD · Syne 700</Display>
            <Display size="sm">Display SM · Syne 600</Display>
            <hr className="divider" />
            <Heading size="xl">Heading XL · Inter 700</Heading>
            <Heading size="lg">Heading LG · Inter 600</Heading>
            <Heading size="md">Heading MD · Inter 600</Heading>
            <Heading size="sm">Heading SM · Inter 600</Heading>
            <hr className="divider" />
            <Body size="lg">Body Large — Inter 400. Real people in India are losing money to digital arrest scams.</Body>
            <Body size="md">Body Medium — Inter 400. Our AI analyzes transcripts in seconds, identifying red flags before harm is done.</Body>
            <Body size="sm">Body Small — Inter 400. Data, explanations, and recommended actions — all in one clear view.</Body>
            <hr className="divider" />
            <Mono size="md" className="text-text-primary block">
              [TRANSCRIPT] · JetBrains Mono 400<br />
              &quot;This is Officer Sharma from CBI. Your Aadhaar number 4523 2341 8876 has been flagged...&quot;
            </Mono>
            <Label>Label text · ALL CAPS · 10px · 0.12em tracking</Label>
          </div>
        </section>

        {/* ── Buttons ── */}
        <section className="py-12 border-b border-border">
          <Heading size="lg" className="mb-8">Buttons</Heading>
          <div className="space-y-6">
            <div>
              <Label className="mb-4 block">Variants</Label>
              <div className="flex flex-wrap gap-4 items-center">
                <Button variant="primary" size="lg">
                  <Shield className="w-4 h-4" />
                  Analyze Transcript
                </Button>
                <Button variant="primary-gradient" size="lg">
                  <Search className="w-4 h-4" />
                  Get Started
                </Button>
                <Button variant="secondary" size="lg">Secondary</Button>
                <Button variant="outline" size="lg">Outline</Button>
                <Button variant="ghost" size="lg">Ghost</Button>
                <Button variant="danger" size="lg">
                  <AlertTriangle className="w-4 h-4" />
                  Danger
                </Button>
              </div>
            </div>
            <div>
              <Label className="mb-4 block">Sizes</Label>
              <div className="flex flex-wrap gap-3 items-center">
                <Button size="xl">Extra Large</Button>
                <Button size="lg">Large</Button>
                <Button size="md">Medium</Button>
                <Button size="sm">Small</Button>
              </div>
            </div>
            <div>
              <Label className="mb-4 block">States</Label>
              <div className="flex flex-wrap gap-3 items-center">
                <Button loading>Loading State</Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>
          </div>
        </section>

        {/* ── Badges ── */}
        <section className="py-12 border-b border-border">
          <Heading size="lg" className="mb-8">Risk Badges</Heading>
          <div className="space-y-6">
            <div>
              <Label className="mb-4 block">Compact Badges</Label>
              <div className="flex flex-wrap gap-3 items-center">
                <Badge risk="low" label="Low Risk" />
                <Badge risk="medium" label="Medium Risk" />
                <Badge risk="high" label="High Risk" />
                <Badge risk="critical" label="Critical" size="md" />
                <Badge risk="neutral" label="Analyzing" />
              </div>
            </div>
            <div>
              <Label className="mb-4 block">Large Risk Indicator</Label>
              <div className="flex flex-wrap gap-4">
                <RiskBadgeLarge risk="low" label="Safe — No Scam Patterns" />
                <RiskBadgeLarge risk="medium" label="Suspicious Activity" />
                <RiskBadgeLarge risk="high" label="High Risk Detected" />
                <RiskBadgeLarge risk="critical" label="Critical — Confirmed Scam" />
              </div>
            </div>
          </div>
        </section>

        {/* ── Cards ── */}
        <section className="py-12 border-b border-border">
          <Heading size="lg" className="mb-8">Cards & Surfaces</Heading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <Heading size="sm" className="mb-2">Default Card</Heading>
              <Body size="sm" muted>
                Glass surface with subtle border. Used for content panels, feature callouts.
              </Body>
            </Card>
            <Card elevated>
              <Heading size="sm" className="mb-2">Elevated Card</Heading>
              <Body size="sm" muted>
                Higher contrast backdrop blur. Used for modals, dropdowns, overlaid panels.
              </Body>
            </Card>
            <Card glow>
              <Heading size="sm" className="mb-2">Glow Card</Heading>
              <Body size="sm" muted>
                Trust-blue glow border. Used sparingly for key CTAs or highlighted features.
              </Body>
            </Card>
            <GlassPanel>
              <Heading size="sm" className="mb-2">Glass Panel</Heading>
              <Body size="sm" muted>
                Larger rounded radius (3xl). Used for major content containers.
              </Body>
            </GlassPanel>
          </div>
        </section>

        {/* ── Glows / Shadows ── */}
        <section className="py-12">
          <Heading size="lg" className="mb-8">Glow Utilities</Heading>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: "glow-trust", cls: "shadow-glow-trust border-border-glow" },
              { label: "glow-accent", cls: "shadow-glow-accent border-accent-teal/30" },
              { label: "glow-risk-high", cls: "shadow-glow-risk-high border-risk-high-border" },
              { label: "glow-risk-medium", cls: "shadow-glow-risk-medium border-risk-medium-border" },
            ].map((g) => (
              <div
                key={g.label}
                className={`h-24 rounded-2xl bg-bg-elevated border transition-all ${g.cls} flex items-center justify-center`}
              >
                <Mono size="sm">{g.label}</Mono>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <div className="pt-8 border-t border-border flex items-center justify-between">
          <Body size="sm" muted>ScamShield Design System — Internal Preview</Body>
          <Button variant="ghost" size="sm" asChild>
            <a href="/">
              <ExternalLink className="w-4 h-4" /> Back to app
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

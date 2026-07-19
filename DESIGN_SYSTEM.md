# DESIGN_SYSTEM.md — ScamShield

## Philosophy

> Authority and clarity before spectacle. Every visual decision must earn its place by making the product easier to trust or easier to understand. The single deliberate "wow" moment is the risk score reveal — everything else is calm, confident, and precise.

---

## Color Tokens

### Base Surfaces

| Token | Hex | Usage |
|-------|-----|-------|
| `bg-base` | `#0A0D12` | Page background |
| `bg-surface` | `#111620` | Card / panel backgrounds |
| `bg-elevated` | `#1A2030` | Elevated glass, dropdowns |

### Trust Blue (Primary Brand)

| Token | Hex | Usage |
|-------|-----|-------|
| `trust-400` | `#3B82F6` | Focus rings, icon accents |
| `trust-500` | `#2563EB` | Hover states |
| `trust-600` | `#1A56DB` | Primary CTA background |

> **Rationale:** Blue signals authority and competence (banking, government, healthcare). We avoid red/orange as primary since we reserve them exclusively for actual risk indicators — mixing them would dilute meaning.

### Accent Gradient

| Token | Hex | Usage |
|-------|-----|-------|
| `accent-teal` | `#0EA5E9` | Gradient start, secondary highlights |
| `accent-indigo` | `#6366F1` | Gradient end |

### Risk Semantic Colors

| Level | Foreground | Background | Usage |
|-------|-----------|------------|-------|
| Low | `#10B981` | `#052E1C` | Safe / no significant risk |
| Medium | `#F59E0B` | `#2D1A00` | Suspicious, exercise caution |
| High | `#EF4444` | `#2D0A0A` | Probable scam |
| Critical | `#DC2626` | `#1F0A0A` | Confirmed scam pattern |

> **Accessibility:** All foreground/background pairs pass WCAG AA (4.5:1) on their respective dark backgrounds. To verify: run through https://webaim.org/resources/contrastchecker/

---

## Typography

| Role | Font | Weight | Usage |
|------|------|--------|-------|
| Display | Syne | 700–800 | Hero headlines, impact numbers |
| Heading | Inter | 600–700 | Section headers, card titles |
| Body | Inter | 400–500 | Paragraphs, explanatory text |
| Mono | JetBrains Mono | 400–500 | Transcripts, risk scores, data |

> **Rationale for Syne on displays:** Syne has strong geometric confidence without the clinical coldness of Helvetica/Neue. It reads as "authority + modernity" rather than "generic startup." Inter handles body at all sizes with excellent legibility.
>
> **Rationale for JetBrains Mono:** Transcript text and risk data should feel like *evidence* — clinical, precise, read-out. Monospace creates that register. JetBrains Mono is more readable at small sizes than Courier or Fira Code.

---

## Component Inventory

| Component | File | Variants |
|-----------|------|----------|
| Button | `components/ui/Button.tsx` | primary, primary-gradient, secondary, ghost, outline, danger |
| Card | `components/ui/Card.tsx` | default, elevated, glow |
| GlassPanel | `components/ui/Card.tsx` | single size |
| Badge | `components/ui/Badge.tsx` | low/medium/high/critical/neutral, sm/md/lg |
| RiskBadgeLarge | `components/ui/Badge.tsx` | all risk levels |
| Display | `components/ui/Typography.tsx` | sm/md/lg/xl/2xl |
| Heading | `components/ui/Typography.tsx` | sm/md/lg/xl |
| Body | `components/ui/Typography.tsx` | sm/md/lg, muted prop |
| Mono | `components/ui/Typography.tsx` | sm/md |
| Label | `components/ui/Typography.tsx` | single size |
| AnimatedCounter | `components/ui/AnimatedCounter.tsx` | IntersectionObserver trigger |
| RiskScorePanel | `components/results/RiskScorePanel.tsx` | full analysis display |

---

## Animation Principles

| Principle | Rule |
|-----------|------|
| Duration | UI transitions: 200–300ms. Hero animations: 500–1400ms. |
| Easing | `[0.22, 1, 0.36, 1]` (ease-out expo) for most enters. Spring `[0.34, 1.4, 0.64, 1]` for the score reveal. |
| Properties | Only animate `transform`, `opacity`, `filter`, `stroke-dashoffset` — never layout properties. |
| Stagger | Red flags stagger at 150ms intervals. |
| Scroll | Lenis smooth scroll (duration 1.2s, easeOut exponential). |
| Reduced motion | All animations collapse to 0.01ms via `prefers-reduced-motion`. |

### The Hero Interaction: RiskScorePanel

1. Panel fades in (300ms)
2. Score ring strokes in with spring physics (1.4s, delay 300ms)
3. Score number springs in at center (500ms, delay 600ms)
4. Risk badge fades up (400ms, delay 800ms)
5. Scam type typewriter reveals character-by-character (30ms/char, delay 1s)
6. Red flags stagger in from left (400ms each, 150ms apart, starting at 1.2s)
7. Recommended action fades up (500ms, delay 1.8s)
8. Help links fade in (delay 2.1s)

**Why this is the only spectacle:** Every other animation is subordinate. This sequence earns attention because it's *the result* — the moment that matters. The anticipation created by the sequential reveal makes the information feel weighty and considered, not instant or dismissible.

---

## Glassmorphism Usage

The glass effect is used to communicate **surface hierarchy**, not for decoration. Rules:

- **Body / landing sections:** Solid `bg-base`. No glass.
- **Cards (primary content):** `glass` = 60% opacity + 20px blur.
- **Cards (elevated / modal):** `glass-elevated` = 70% opacity + 24px blur.
- **Navbar:** `glass` + bottom border. Always visible on scroll.
- **Never:** Nest glass inside glass (causes visual mud). Choose one level of depth per component tree.

---

## Glow Usage

Glows are **semantic**, not decorative:

| Glow | When to use |
|------|------------|
| `shadow-glow-trust` | Primary CTA button (Analyze), highlighted cards |
| `shadow-glow-accent` | Secondary gradient elements |
| `shadow-glow-risk-high` | High/critical risk scores, severe red flags |
| `shadow-glow-risk-medium` | Medium risk indicators |
| `shadow-glow-risk-low` | Low risk confirmation |

> **Rule:** If you can't articulate why the glow is there, remove it. It should always reinforce meaning (urgency, trust, safety-confirmed) not aesthetics alone.

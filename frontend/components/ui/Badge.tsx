import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md font-sans font-semibold uppercase tracking-wide border transition-colors",
  {
    variants: {
      risk: {
        low: "bg-risk-low-bg text-risk-low border-risk-low-border text-xs px-2.5 py-1",
        medium: "bg-risk-medium-bg text-risk-medium border-risk-medium-border text-xs px-2.5 py-1",
        high: "bg-risk-high-bg text-risk-high border-risk-high-border text-xs px-2.5 py-1",
        critical:
          "bg-risk-critical-bg text-risk-critical border-risk-critical-border text-xs px-2.5 py-1",
        neutral:
          "bg-bg-elevated text-text-secondary border-border text-xs px-2.5 py-1",
      },
      size: {
        sm: "text-[0.625rem] px-2 py-0.5 tracking-[0.1em]",
        md: "text-xs px-2.5 py-1 tracking-[0.08em]",
        lg: "text-sm px-3 py-1.5 tracking-[0.06em]",
      },
    },
    defaultVariants: {
      risk: "neutral",
      size: "md",
    },
  }
);

const RISK_DOTS: Record<string, string> = {
  low: "bg-risk-low",
  medium: "bg-risk-medium",
  high: "bg-risk-high",
  critical: "bg-risk-critical animate-pulse",
  neutral: "bg-text-tertiary",
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  showDot?: boolean;
  label?: string;
}

export function Badge({
  className,
  risk,
  size,
  showDot = true,
  label,
  children,
  ...props
}: BadgeProps) {
  const dotClass = RISK_DOTS[risk ?? "neutral"];

  return (
    <span className={cn(badgeVariants({ risk, size }), className)} {...props}>
      {showDot && (
        <span className={cn("inline-block w-1.5 h-1.5 rounded-full", dotClass)} />
      )}
      {label ?? children}
    </span>
  );
}

export function RiskBadgeLarge({
  risk,
  label,
}: {
  risk: "low" | "medium" | "high" | "critical";
  label: string;
}) {
  const colorMap = {
    low: { border: "border-risk-low/40", text: "text-risk-low", bg: "bg-risk-low-bg", dot: "bg-risk-low" },
    medium: { border: "border-risk-medium/40", text: "text-risk-medium", bg: "bg-risk-medium-bg", dot: "bg-risk-medium" },
    high: { border: "border-risk-high/40", text: "text-risk-high", bg: "bg-risk-high-bg", dot: "bg-risk-high" },
    critical: { border: "border-risk-critical/40", text: "text-risk-critical", bg: "bg-risk-critical-bg", dot: "bg-risk-critical" },
  };
  const c = colorMap[risk];

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-2xl border px-5 py-3",
        c.bg,
        c.border
      )}
    >
      <span className={cn("w-3 h-3 rounded-full", c.dot, risk === "critical" && "animate-pulse")} />
      <span className={cn("text-base font-semibold font-sans tracking-tight", c.text)}>
        {label}
      </span>
    </div>
  );
}

import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  elevated?: boolean;
  hoverable?: boolean;
  padding?: "sm" | "md" | "lg" | "none";
  as?: React.ElementType;
}

export function Card({
  children,
  className,
  glow = false,
  elevated = false,
  hoverable = false,
  padding = "md",
  as: Tag = "div",
}: CardProps) {
  const paddingMap = {
    none: "",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (
    <Tag
      className={cn(
        // Glass surface base
        "rounded-2xl border transition-all duration-300 ease-out",
        elevated
          ? "glass-elevated border-border-glow/40 shadow-glow-trust-sm"
          : "glass border-border",
        // Optional trust glow
        glow && "shadow-glow-trust border-border-glow",
        hoverable && "hover:-translate-y-1 hover:shadow-glow-trust hover:border-border-glow/50",
        paddingMap[padding],
        className
      )}
    >
      {children}
    </Tag>
  );
}

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
}

export function GlassPanel({ children, className }: GlassPanelProps) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-gradient-card glass p-6 shadow-glass",
        className
      )}
    >
      {children}
    </div>
  );
}

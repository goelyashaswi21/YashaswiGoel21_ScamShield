import { cn } from "@/lib/utils";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
}

export function Display({
  children,
  className,
  as: Tag = "h1",
  size = "lg",
}: TypographyProps & { size?: "sm" | "md" | "lg" | "xl" | "2xl" }) {
  const sizeMap = {
    "2xl": "text-[5rem] md:text-[6rem] font-display font-extrabold leading-[1.04] tracking-[-0.04em]",
    xl: "text-[3.5rem] md:text-[4.5rem] font-display font-bold leading-[1.08] tracking-[-0.03em]",
    lg: "text-[2.5rem] md:text-[3rem] font-display font-bold leading-[1.1] tracking-[-0.02em]",
    md: "text-[2rem] md:text-[2.5rem] font-display font-bold leading-[1.15] tracking-[-0.015em]",
    sm: "text-[1.5rem] md:text-[1.875rem] font-display font-semibold leading-[1.2]",
  };
  return (
    <Tag className={cn(sizeMap[size], "text-text-primary", className)}>
      {children}
    </Tag>
  );
}

export function Heading({
  children,
  className,
  as: Tag = "h2",
  size = "md",
}: TypographyProps & { size?: "sm" | "md" | "lg" | "xl" }) {
  const sizeMap = {
    xl: "text-[2.25rem] font-bold leading-[1.2] tracking-[-0.015em]",
    lg: "text-[1.75rem] font-semibold leading-[1.25] tracking-[-0.01em]",
    md: "text-[1.375rem] font-semibold leading-[1.3]",
    sm: "text-[1.125rem] font-semibold leading-[1.4]",
  };
  return (
    <Tag className={cn("font-sans", sizeMap[size], "text-text-primary", className)}>
      {children}
    </Tag>
  );
}

export function Body({
  children,
  className,
  as: Tag = "p",
  size = "md",
  muted = false,
}: TypographyProps & { size?: "sm" | "md" | "lg"; muted?: boolean }) {
  const sizeMap = {
    lg: "text-[1.125rem] leading-[1.7]",
    md: "text-[1rem] leading-[1.65]",
    sm: "text-[0.875rem] leading-[1.6]",
  };
  return (
    <Tag
      className={cn(
        "font-sans",
        sizeMap[size],
        muted ? "text-text-secondary" : "text-text-primary",
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function Mono({
  children,
  className,
  as: Tag = "span",
  size = "md",
}: TypographyProps & { size?: "sm" | "md" }) {
  const sizeMap = {
    md: "text-[0.9375rem] leading-[1.7]",
    sm: "text-[0.8125rem] leading-[1.6]",
  };
  return (
    <Tag
      className={cn(
        "font-mono",
        sizeMap[size],
        "text-text-secondary",
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function Label({
  children,
  className,
}: TypographyProps) {
  return (
    <span
      className={cn(
        "text-[0.7rem] font-sans font-semibold uppercase tracking-[0.12em] text-text-tertiary",
        className
      )}
    >
      {children}
    </span>
  );
}

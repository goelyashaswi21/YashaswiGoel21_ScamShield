import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Slot } from "@radix-ui/react-slot";

const buttonVariants = cva(
  // Base styles
  "inline-flex items-center justify-center gap-2 rounded-xl font-sans font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust-400 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base disabled:pointer-events-none disabled:opacity-40 select-none whitespace-nowrap",
  {
    variants: {
      variant: {
        primary:
          "bg-trust-600 text-white hover:bg-trust-500 shadow-glow-trust-sm hover:shadow-glow-trust hover:scale-[1.02] active:scale-[0.98]",
        "primary-gradient":
          "bg-gradient-accent text-white hover:opacity-90 shadow-glow-accent hover:scale-[1.02] active:scale-[0.98]",
        secondary:
          "glass text-text-primary hover:bg-bg-elevated border border-border hover:border-border-glow hover:scale-[1.02] active:scale-[0.98]",
        ghost:
          "text-text-secondary hover:text-text-primary hover:bg-bg-elevated hover:scale-[1.02] active:scale-[0.98]",
        danger:
          "bg-risk-high-bg text-risk-high border border-risk-high-border hover:bg-risk-high/10 hover:scale-[1.02] active:scale-[0.98]",
        outline:
          "border border-trust-600 text-trust-400 hover:bg-trust-600/10 hover:scale-[1.02] active:scale-[0.98]",
      },
      size: {
        sm: "h-8 px-3 text-sm rounded-lg gap-1.5",
        md: "h-10 px-5 text-sm",
        lg: "h-12 px-7 text-base",
        xl: "h-14 px-9 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span>Analyzing…</span>
        </>
      ) : (
        children
      )}
    </Comp>
  );
}

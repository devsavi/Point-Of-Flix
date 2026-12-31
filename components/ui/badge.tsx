import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium leading-none whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-solid text-on-solid",
        surface: "border-line bg-surface text-text",
        tint: "border-transparent bg-tint text-text",
        accent: "border-transparent bg-accent text-on-accent",
        outline: "border-line bg-transparent text-text",
        ahead: "border-transparent bg-status-ahead-bg text-status-ahead",
        behind: "border-transparent bg-status-behind-bg text-status-behind",
        track: "border-transparent bg-status-track-bg text-status-track",
        danger: "border-transparent bg-status-danger-bg text-status-danger",
      },
    },
    defaultVariants: {
      variant: "surface",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

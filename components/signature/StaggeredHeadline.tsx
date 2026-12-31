"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface StaggeredHeadlineProps {
  first: string;
  second: string;
  aside?: ReactNode;
  as?: "h1" | "h2" | "p";
  size?: "hero" | "section";
  className?: string;
}

export function StaggeredHeadline({
  first,
  second,
  aside,
  as: Tag = "h1",
  size = "hero",
  className,
}: StaggeredHeadlineProps) {
  const reduce = useReducedMotion();
  const variants = {
    hidden: { opacity: reduce ? 1 : 0, y: reduce ? 0 : 18 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <Tag
      className={cn(
        size === "hero" ? "type-hero" : "type-section",
        "text-text",
        className,
      )}
    >
      <motion.span
        className="block"
        initial="hidden"
        animate="show"
        variants={variants}
        transition={{ duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        {first}
      </motion.span>
      <motion.span
        className="mt-1 flex flex-col gap-3 md:flex-row md:items-end md:gap-5"
        initial="hidden"
        animate="show"
        variants={variants}
        transition={{
          duration: reduce ? 0 : 0.48,
          delay: reduce ? 0 : 0.08,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        {aside ? (
          <span className="order-2 hidden max-w-[14rem] shrink-0 pb-3 font-body text-sm font-normal leading-snug tracking-normal text-muted lg:order-1 lg:block">
            {aside}
          </span>
        ) : null}
        <span className="order-1 block lg:order-2">{second}</span>
      </motion.span>
    </Tag>
  );
}

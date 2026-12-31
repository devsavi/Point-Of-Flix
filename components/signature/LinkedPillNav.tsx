"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Neck } from "@/components/signature/Neck";
import { NAV_ITEMS, type NavItem } from "@/lib/brand";
import { cn } from "@/lib/utils";

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface LinkedPillNavProps {
  className?: string;
  items?: readonly NavItem[];
  activeHref?: string;
  onSelect?: (href: string) => void;
  layoutId?: string;
}

export function LinkedPillNav({
  className = "",
  items = NAV_ITEMS,
  activeHref,
  onSelect,
  layoutId = "linked-nav-fill",
}: LinkedPillNavProps) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <nav aria-label="Primary" className={className}>
      <ul className="flex items-center">
        {items.map((item, index) => {
          const active = activeHref
            ? activeHref === item.href
            : isActivePath(pathname, item.href);

          const sharedClass = cn(
            "relative flex h-11 items-center rounded-full border px-4 text-sm whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            active
              ? "border-transparent text-on-solid"
              : "border-line text-text hover:bg-surface",
          );

          const inner = (
            <>
              {active ? (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-full bg-solid"
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
                  }
                />
              ) : null}
              <span className="relative z-10 font-medium">{item.label}</span>
            </>
          );

          return (
            <Fragment key={item.href}>
              {index > 0 ? (
                <li aria-hidden="true" className="-mx-px flex text-line">
                  <Neck />
                </li>
              ) : null}
              <li className="relative">
                {onSelect ? (
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => onSelect(item.href)}
                    className={sharedClass}
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={sharedClass}
                  >
                    {inner}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ul>
    </nav>
  );
}

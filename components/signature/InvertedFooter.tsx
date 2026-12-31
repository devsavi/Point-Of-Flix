"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { APP_NAME, FOOTER_COLUMNS, TMDB_ATTRIBUTION } from "@/lib/brand";
import { cn } from "@/lib/utils";

export interface InvertedFooterProps {
  className?: string;
  showTmdbAttribution?: boolean;
}

export function InvertedFooter({
  className,
  showTmdbAttribution = TMDB_ATTRIBUTION.connected,
}: InvertedFooterProps) {
  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      className={cn(
        "relative mt-16 md:mt-24 bg-footer-bg text-footer-fg",
        className,
      )}
    >
      <button
        type="button"
        onClick={scrollTop}
        aria-label="Scroll back to top"
        className="absolute -top-10 left-1/2 grid h-11 w-28 -translate-x-1/2 place-items-center rounded-t-[999px] bg-footer-bg text-footer-fg transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ArrowUp size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>

      <div className="container-reel pb-24 pt-16 md:pb-12">
        <div className="grid gap-10 md:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="font-display text-4xl leading-none">
              <span className="inline-flex items-baseline">
                <span>{APP_NAME}</span>
                <span
                  aria-hidden="true"
                  className="ml-[0.08em] inline-block h-[0.28em] w-[0.28em] rounded-full bg-footer-fg"
                />
              </span>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-footer-muted">
              One calm place for every movie and series you plan to watch —
              lists, episodes, deadlines, coverage, and shareable milestones.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="type-small font-semibold text-footer-muted">
                  {column.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-[28px] items-center text-sm text-footer-fg transition-opacity hover:opacity-75"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-footer-line pt-6 type-small text-footer-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            {showTmdbAttribution
              ? TMDB_ATTRIBUTION.notice
              : "Plan your queue, track every episode, and keep your watch history in one place."}
          </p>
          <p>
            © {new Date().getFullYear()} {APP_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
}

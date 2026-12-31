"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import type { TitleProgress } from "@/lib/library/selectors";
import type { Title } from "@/lib/library/types";
import { cn, formatRuntime } from "@/lib/utils";

export interface HeroSlideEntry {
  title: Title;
  progress: TitleProgress;
}

export interface HeroSlideshowProps {
  slides: HeroSlideEntry[];
  mode: "ongoing" | "latest";
  onWatchNextEpisode: (entry: HeroSlideEntry) => void;
}

const AUTO_ADVANCE_MS = 6000;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? "100%" : "-100%",
  }),
  center: {
    x: "0%",
  },
  exit: (direction: number) => ({
    x: direction > 0 ? "-100%" : "100%",
  }),
};

export function HeroSlideshow({
  slides,
  mode,
  onWatchNextEpisode,
}: HeroSlideshowProps) {
  const reduce = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const count = slides.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;

  useEffect(() => {
    setActiveIndex(0);
    setDirection(1);
  }, [mode]);

  useEffect(() => {
    if (count <= 1 || isPaused || reduce) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((current) => (current + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [count, isPaused, reduce]);

  const go = (dir: -1 | 1) => {
    if (count <= 1) return;
    setDirection(dir);
    setActiveIndex((current) => (current + dir + count) % count);
  };

  const goTo = (idx: number) => {
    if (idx === safeIndex) return;
    setDirection(idx > safeIndex ? 1 : -1);
    setActiveIndex(idx);
  };

  if (count === 0) {
    return (
      <div className="flex h-[clamp(300px,46svh,440px)] w-full flex-col items-center justify-center rounded-[24px] border border-line bg-surface p-8 text-center sm:h-[clamp(340px,50svh,480px)] lg:h-[clamp(380px,calc(100svh-168px),560px)]">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Your queue is empty
        </p>
        <h2 className="mt-2 font-display text-3xl text-text">
          Discover something new
        </h2>
        <p className="mt-2 max-w-xs text-sm text-muted">
          Browse trending films and series to start tracking your watchlist.
        </p>
        <Link
          href="/discover"
          className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-solid px-6 text-sm font-semibold text-on-solid transition-transform duration-200 hover:-translate-y-0.5"
        >
          Browse Discover
        </Link>
      </div>
    );
  }

  const current = slides[safeIndex]!;
  const detailHref =
    current.title.type === "movie"
      ? `/movie/${current.title.id}`
      : `/tv/${current.title.id}`;
  const isOngoing = mode === "ongoing";

  const eyebrow = isOngoing
    ? "In progress"
    : current.title.type === "movie"
      ? "Latest film"
      : "Latest series";

  return (
    <motion.div
      initial={{ scale: reduce ? 1 : 1.04, opacity: reduce ? 1 : 0.9 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative h-[clamp(300px,46svh,440px)] w-full overflow-hidden rounded-[24px] sm:h-[clamp(340px,50svh,480px)] lg:h-[clamp(380px,calc(100svh-168px),560px)]"
      role="region"
      aria-roledescription="carousel"
      aria-label={isOngoing ? "Ongoing titles slideshow" : "Latest titles slideshow"}
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
      onTouchStart={(event) =>
        setTouchStartX(event.touches[0]?.clientX ?? null)
      }
      onTouchEnd={(event) => {
        if (touchStartX === null) return;
        const endX = event.changedTouches[0]?.clientX ?? touchStartX;
        const delta = endX - touchStartX;
        if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
        setTouchStartX(null);
      }}
    >
      {/* Top controls bar (fixed outside sliding track) */}
      {count > 1 ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4 sm:p-5">
          <span className="poster-badge pointer-events-auto rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums backdrop-blur-sm">
            {safeIndex + 1} / {count}
          </span>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous slide"
              className="poster-badge grid h-10 w-10 place-items-center rounded-full backdrop-blur-sm transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next slide"
              className="poster-badge grid h-10 w-10 place-items-center rounded-full backdrop-blur-sm transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={`${mode}-${current.title.id}`}
          custom={direction}
          variants={slideVariants}
          initial={reduce ? false : "enter"}
          animate="center"
          exit={reduce ? undefined : "exit"}
          transition={
            reduce
              ? { duration: 0 }
              : { type: "tween", duration: 0.48, ease: [0.22, 1, 0.36, 1] }
          }
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          <PosterArtwork
            title={current.title}
            variant="backdrop"
            size="w1280"
            priority={safeIndex === 0}
            className="h-full w-full rounded-[24px]"
            ariaLabel={current.title.name}
          >
            {/* Bottom caption & actions */}
            <div className="poster-hero-scrim absolute inset-x-0 bottom-0 flex flex-col justify-end p-5 pt-16 sm:p-7 sm:pt-24">
              <p className="poster-caption-soft text-[11px] font-medium uppercase tracking-[0.14em]">
                {eyebrow}
              </p>

              <Link
                href={detailHref}
                className="mt-1.5 block w-fit max-w-full rounded-[6px] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <h2 className="line-clamp-2 font-display text-[clamp(2rem,8vw,3.25rem)] leading-[1.02]">
                  {current.title.name}
                </h2>
              </Link>

              {isOngoing ? (
                <>
                  <p className="poster-caption-soft mt-1.5 text-sm">
                    {current.progress.nextEpisode
                      ? `Up next S${current.progress.nextEpisode.season_number} · E${String(current.progress.nextEpisode.episode_number).padStart(2, "0")}`
                      : `${current.title.year} · ${formatRuntime(current.title.runtime)}`}
                  </p>

                  <div
                    className="poster-progress-track mt-5 h-[3px] w-full overflow-hidden rounded-full"
                    role="progressbar"
                    aria-valuenow={current.progress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Watch progress for ${current.title.name}`}
                  >
                    <div
                      className="poster-progress-fill h-full rounded-full transition-[width] duration-300 ease-out"
                      style={{ width: `${current.progress.percent}%` }}
                    />
                  </div>

                  <div className="poster-caption-soft mt-2.5 flex items-center justify-between gap-3 text-[13px] tabular-nums">
                    <span>
                      {current.progress.watched} of {current.progress.total}{" "}
                      {current.title.type === "movie"
                        ? current.progress.total === 1
                          ? "film"
                          : "films"
                        : current.progress.total === 1
                          ? "episode"
                          : "episodes"}
                    </span>
                    <span className="font-medium text-[var(--poster-ink)]">
                      {current.progress.percent}%
                    </span>
                  </div>
                </>
              ) : (
                <div className="mt-2 space-y-1.5">
                  <p className="poster-caption-soft flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span>{current.title.year}</span>
                    {current.title.genres[0] ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{current.title.genres[0]}</span>
                      </>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <span>{formatRuntime(current.title.runtime)}</span>
                    {current.title.rating > 0 ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--poster-ink)]">
                          <Star
                            size={12}
                            className="fill-star text-star"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {current.title.rating.toFixed(1)}
                          </span>
                        </span>
                      </>
                    ) : null}
                  </p>
                  {current.title.overview ? (
                    <p className="poster-caption-soft line-clamp-2 max-w-md text-[13px] leading-relaxed">
                      {current.title.overview}
                    </p>
                  ) : null}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                {isOngoing && current.progress.nextEpisode ? (
                  <button
                    type="button"
                    onClick={() => onWatchNextEpisode(current)}
                    className="poster-cta inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 motion-reduce:transition-none"
                  >
                    <Play size={14} className="fill-current" aria-hidden="true" />
                    Watch next episode
                  </button>
                ) : (
                  <Link
                    href={detailHref}
                    className="poster-cta inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 motion-reduce:transition-none"
                  >
                    <Play size={14} className="fill-current" aria-hidden="true" />
                    Open title
                  </Link>
                )}

                {count > 1 ? (
                  <div
                    className="flex items-center gap-1.5"
                    aria-label="Slide indicators"
                  >
                    {slides.map((slide, idx) => {
                      const active = idx === safeIndex;
                      return (
                        <button
                          key={`${mode}-${slide.title.id}`}
                          type="button"
                          onClick={() => goTo(idx)}
                          aria-label={`Show slide ${idx + 1}: ${slide.title.name}`}
                          aria-current={active ? "true" : undefined}
                          className="grid h-8 place-items-center px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <span
                            className={cn(
                              "block h-1.5 rounded-full transition-all duration-200",
                              active
                                ? "w-6 bg-[var(--poster-ink)]"
                                : "w-1.5 bg-[var(--poster-progress-track)] hover:bg-[var(--poster-ink-soft)]",
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>
          </PosterArtwork>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

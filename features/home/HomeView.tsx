"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Play,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { ArrowButton } from "@/components/signature/ArrowButton";
import { MarqueeBand } from "@/components/signature/MarqueeBand";
import { PosterCard } from "@/components/signature/PosterCard";
import { StaggeredHeadline } from "@/components/signature/StaggeredHeadline";
import { TiltedCarousel } from "@/components/signature/TiltedCarousel";
import {
  EmptyState,
  ErrorState,
  PageSkeleton,
} from "@/components/shell/LibraryStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { listSwatchClassName, posterClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getContinueWatching,
  getListCoverage,
  getListTitles,
  getNearestDeadline,
  getTitleProgress,
  getTitleTracking,
  getTonightsPick,
  getTotalWatchedMinutes,
  getWatchStreakDays,
} from "@/lib/library/selectors";
import {
  cn,
  formatHours,
  formatRuntime,
  formatShortDate,
  pluralize,
} from "@/lib/utils";

type TrendingFilter = "all" | "movie" | "tv";

export function HomeView() {
  const {
    snapshot,
    loading,
    error,
    reload,
    toggleFavorite,
    toggleEpisodeWatched,
  } = useLibrary();
  const reduce = useReducedMotion();
  const [trendingFilter, setTrendingFilter] = useState<TrendingFilter>("all");
  const [trendingPage, setTrendingPage] = useState(0);
  const [trendingTouchStart, setTrendingTouchStart] = useState<number | null>(
    null,
  );
  const [continueRef] = useEmblaCarousel({
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });

  const trendingItems = useMemo(() => {
    if (!snapshot) return [];
    const base = [...snapshot.titles]
      .sort(
        (a, b) =>
          (a.trending_rank ?? 99) - (b.trending_rank ?? 99) ||
          b.rating - a.rating,
      )
      .filter((t) => trendingFilter === "all" || t.type === trendingFilter);
    return base;
  }, [snapshot, trendingFilter]);

  if (loading) return <PageSkeleton />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load your home overview."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  const continueWatching = getContinueWatching(snapshot);
  const heroEntry = continueWatching[0] ?? {
    title: snapshot.titles[0]!,
    progress: getTitleProgress(snapshot, snapshot.titles[0]!),
  };
  const heroDetailHref =
    heroEntry.title.type === "movie"
      ? `/movie/${heroEntry.title.id}`
      : `/tv/${heroEntry.title.id}`;

  const tonightsPick = getTonightsPick(snapshot);
  const nearestDeadline = getNearestDeadline(snapshot);
  const totalMinutes = getTotalWatchedMinutes(snapshot);
  const streakDays = getWatchStreakDays(snapshot);

  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(trendingItems.length / pageSize));
  const safePage = Math.min(trendingPage, totalPages - 1);
  const trendingPages = Array.from({ length: totalPages }, (_, pageIdx) =>
    trendingItems.slice(pageIdx * pageSize, pageIdx * pageSize + pageSize),
  );
  const goTrendingPage = (direction: -1 | 1) => {
    setTrendingPage((current) => (current + direction + totalPages) % totalPages);
  };

  const handleHeroNextEpisode = async () => {
    const nextEp = heroEntry.progress.nextEpisode;
    if (nextEp) {
      await toggleEpisodeWatched(heroEntry.title.id, nextEp.id);
      toast.success(
        `Marked S${nextEp.season_number}E${nextEp.episode_number} “${nextEp.name}” watched`,
      );
    }
  };

  const marqueeWords = [
    "Plan what you watch",
    "Every episode counts",
    "No spoilers, just progress",
    "Curate your watchlist",
  ];

  return (
    <div className="pb-6">
      {/* Hero */}
      <section className="container-reel flex min-h-[calc(100svh-76px-72px)] items-center py-4 md:min-h-[calc(100svh-76px)] md:py-8">
        <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          {/* In-progress card (top on mobile, right on desktop) */}
          <div className="order-1 lg:order-2">
            <motion.div
                initial={{ scale: reduce ? 1 : 1.05, opacity: reduce ? 1 : 0.9 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  posterClassName(heroEntry.title.art),
                  "relative h-[clamp(300px,46svh,440px)] w-full rounded-[24px] sm:h-[clamp(340px,50svh,480px)] lg:h-[clamp(380px,calc(100svh-168px),560px)]",
                )}
              >
                <div className="poster-hero-scrim absolute inset-x-0 bottom-0 flex flex-col justify-end p-5 pt-16 sm:p-7 sm:pt-24">
                  <p className="poster-caption-soft text-[11px] font-medium uppercase tracking-[0.14em]">
                    {heroEntry.progress.percent >= 100
                      ? "Completed"
                      : heroEntry.progress.percent > 0
                        ? "In progress"
                        : "Up next"}
                  </p>

                  <Link
                    href={heroDetailHref}
                    className="mt-1.5 block w-fit rounded-[6px] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <h2 className="font-display text-[clamp(2.25rem,8.5vw,3.25rem)] leading-[1.02]">
                      {heroEntry.title.name}
                    </h2>
                  </Link>

                  <p className="poster-caption-soft mt-1.5 text-sm">
                    {heroEntry.progress.nextEpisode
                      ? `Up next S${heroEntry.progress.nextEpisode.season_number} · E${String(heroEntry.progress.nextEpisode.episode_number).padStart(2, "0")}`
                      : `${heroEntry.title.year} · ${formatRuntime(heroEntry.title.runtime)}`}
                  </p>

                  <div
                    className="poster-progress-track mt-5 h-[3px] w-full overflow-hidden rounded-full"
                    role="progressbar"
                    aria-valuenow={heroEntry.progress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Watch progress for ${heroEntry.title.name}`}
                  >
                    <div
                      className="poster-progress-fill h-full rounded-full transition-[width] duration-300 ease-out"
                      style={{ width: `${heroEntry.progress.percent}%` }}
                    />
                  </div>

                  <div className="poster-caption-soft mt-2.5 flex items-center justify-between gap-3 text-[13px] tabular-nums">
                    <span>
                      {heroEntry.progress.watched} of {heroEntry.progress.total}{" "}
                      {heroEntry.title.type === "movie"
                        ? heroEntry.progress.total === 1
                          ? "film"
                          : "films"
                        : heroEntry.progress.total === 1
                          ? "episode"
                          : "episodes"}
                    </span>
                    <span className="font-medium text-[var(--poster-ink)]">
                      {heroEntry.progress.percent}%
                    </span>
                  </div>

                  <div className="mt-6">
                    {heroEntry.progress.nextEpisode ? (
                      <button
                        type="button"
                        onClick={() => void handleHeroNextEpisode()}
                        className="poster-cta inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 motion-reduce:transition-none"
                      >
                        <Play size={14} className="fill-current" aria-hidden="true" />
                        Watch next episode
                      </button>
                    ) : (
                      <Link
                        href={heroDetailHref}
                        className="poster-cta inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 motion-reduce:transition-none"
                      >
                        <Play size={14} className="fill-current" aria-hidden="true" />
                        Open title
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
          </div>

          {/* Left staggered headline */}
          <div className="order-2 lg:order-1">
            <StaggeredHeadline
              first="Plan what"
              second="you watch"
              aside="Multiple watchlists, episode progress, and gentle deadlines in one calm journal."
            />

            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 lg:mt-8">
              <ArrowButton label="Add a title" href="/discover" />
              <Link
                href="/lists"
                className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-muted transition-colors hover:text-text"
              >
                {continueWatching.length}{" "}
                {continueWatching.length === 1 ? "show" : "shows"} in progress ·{" "}
                {snapshot.watchlists.length}{" "}
                {snapshot.watchlists.length === 1 ? "list" : "lists"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Bento row */}
      <section className="container-reel section-gap" aria-label="At a glance">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Tonight's pick (tint) */}
          <div className="flex flex-col justify-between rounded-[24px] bg-tint p-6 text-text lg:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-tint-muted">
                  Tonight’s pick
                </p>
                {tonightsPick ? (
                  <>
                    <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
                      {tonightsPick.title.name}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm text-tint-muted">
                      {tonightsPick.reason}
                    </p>
                  </>
                ) : null}
              </div>
              {tonightsPick ? (
                <div
                  className={cn(
                    posterClassName(tonightsPick.title.art),
                    "hidden h-28 w-20 shrink-0 rounded-[12px] sm:block",
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </div>

            {tonightsPick ? (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 type-small font-medium text-text">
                  <Star
                    size={13}
                    className="fill-accent text-accent"
                    aria-hidden="true"
                  />
                  {tonightsPick.title.rating.toFixed(1)} ·{" "}
                  {tonightsPick.title.genres[0]}
                </span>
                <Button asChild size="sm">
                  <Link
                    href={
                      tonightsPick.title.type === "movie"
                        ? `/movie/${tonightsPick.title.id}`
                        : `/tv/${tonightsPick.title.id}`
                    }
                  >
                    Start watching
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : null}
          </div>

          {/* Nearest deadline (surface) */}
          <div className="flex flex-col justify-between rounded-[24px] border border-line bg-surface p-6">
            <div>
              <p className="text-[13px] font-medium text-muted">
                Nearest deadline
              </p>
              {nearestDeadline ? (
                <>
                  <h2 className="mt-2 font-display text-2xl leading-tight text-text">
                    {nearestDeadline.plan.label}
                  </h2>
                  <p className="mt-1.5 type-small text-muted">
                    Due {formatShortDate(nearestDeadline.plan.deadline)} ·{" "}
                    {nearestDeadline.paceLabel}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-muted">No active deadlines.</p>
              )}
            </div>

            {nearestDeadline ? (
              <div className="mt-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      nearestDeadline.status === "behind"
                        ? "behind"
                        : nearestDeadline.status === "ahead"
                          ? "ahead"
                          : "track"
                    }
                  >
                    {nearestDeadline.statusLabel}
                  </Badge>
                  <span className="type-small tabular-nums text-muted">
                    {nearestDeadline.percent}%
                  </span>
                </div>
                <Progress value={nearestDeadline.percent} />
              </div>
            ) : (
              <Button asChild variant="outline" size="sm" className="mt-4 w-fit">
                <Link href="/planner">Open planner</Link>
              </Button>
            )}
          </div>

          {/* Hours watched + streak */}
          <div className="grid grid-rows-2 gap-4">
            <div className="flex flex-col justify-between rounded-[24px] border border-line bg-surface p-5">
              <p className="text-[13px] font-medium text-muted">Hours watched</p>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl leading-none tabular-nums text-text">
                  {formatHours(totalMinutes)}
                </span>
                <span className="type-small text-muted">hrs total</span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[24px] bg-accent p-5 text-on-accent">
              <p className="inline-flex items-center gap-1.5 text-[13px] font-medium opacity-90">
                <Flame size={14} aria-hidden="true" />
                Current streak
              </p>
              <p className="text-base font-semibold leading-snug">
                {streakDays > 0
                  ? `${pluralize(streakDays, "day")} straight. Keep one short episode queued.`
                  : "Watch a short episode tonight to start a streak."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Continue watching */}
      <section className="container-reel section-gap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="type-section text-text">Continue watching</h2>
          <ArrowButton label="Find more" href="/discover" />
        </div>

        {continueWatching.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="Nothing in progress yet"
              description="Start tracking a movie or series from Discover to pick up right where you paused."
              actionLabel="Browse Discover"
              actionHref="/discover"
            />
          </div>
        ) : (
          <>
            {/* Swipeable Embla row on small screens */}
            <div className="mt-8 md:hidden" ref={continueRef}>
              <div className="flex gap-4">
                {continueWatching.map(({ title, progress }) => {
                  const tracking = getTitleTracking(snapshot, title.id);
                  return (
                    <div key={title.id} className="min-w-0 shrink-0 basis-[76%]">
                      <PosterCard
                        title={title}
                        progress={progress}
                        favorite={tracking?.favorite ?? false}
                        onFavorite={(t) => void toggleFavorite(t.id)}
                        actionLabel={
                          progress.nextEpisode
                            ? `Mark S${progress.nextEpisode.season_number}E${progress.nextEpisode.episode_number}`
                            : "Open"
                        }
                        onAction={
                          progress.nextEpisode
                            ? () => {
                                const ep = progress.nextEpisode!;
                                void toggleEpisodeWatched(title.id, ep.id);
                                toast.success(`Marked “${ep.name}” watched`);
                              }
                            : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clean 4-column grid on desktop */}
            <div className="mt-8 hidden grid-cols-2 gap-4 md:grid lg:grid-cols-4">
              {continueWatching.slice(0, 4).map(({ title, progress }) => {
                const tracking = getTitleTracking(snapshot, title.id);
                return (
                  <PosterCard
                    key={title.id}
                    title={title}
                    progress={progress}
                    favorite={tracking?.favorite ?? false}
                    onFavorite={(t) => void toggleFavorite(t.id)}
                    actionLabel={
                      progress.nextEpisode
                        ? `Mark S${progress.nextEpisode.season_number}E${progress.nextEpisode.episode_number}`
                        : "Open"
                    }
                    onAction={
                      progress.nextEpisode
                        ? () => {
                            const ep = progress.nextEpisode!;
                            void toggleEpisodeWatched(title.id, ep.id);
                            toast.success(`Marked “${ep.name}” watched`);
                          }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Your lists (Tilted carousel) */}
      <section className="container-reel section-gap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="type-section text-text">Your lists</h2>
          <ArrowButton label="Manage lists" href="/lists" />
        </div>

        <div className="mt-8">
          <TiltedCarousel
            label="Your watchlists"
            items={snapshot.watchlists}
            renderItem={(list, isCenter) => {
              const titles = getListTitles(snapshot, list.id);
              const cover = titles[0];
              const coverage = getListCoverage(snapshot, list.id);
              const cardContent = (
                <div className="rounded-[24px] border border-line bg-surface p-2.5">
                  <div
                    className={cn(
                      cover
                        ? posterClassName(cover.art)
                        : listSwatchClassName(list.color),
                      "aspect-[4/5] w-full rounded-[16px]",
                    )}
                  >
                    <div className="flex items-center justify-between p-3.5">
                      <span
                        className="poster-badge grid h-10 w-10 place-items-center rounded-full text-lg"
                        aria-hidden="true"
                      >
                        {list.emoji}
                      </span>
                      <span className="poster-badge rounded-full px-2.5 py-1 text-[12px] font-semibold tabular-nums">
                        {coverage.percent}%
                      </span>
                    </div>
                    <div className="poster-gradient-scrim absolute inset-x-0 bottom-0 p-4 pt-16">
                      <p className="font-display text-2xl leading-tight">
                        {list.name}
                      </p>
                      <p className="poster-caption-soft mt-1 type-small">
                        {pluralize(coverage.titleCount, "title")} ·{" "}
                        {formatRuntime(coverage.remainingMinutes)} left
                      </p>
                    </div>
                  </div>
                </div>
              );

              if (isCenter) {
                return (
                  <Link
                    href={`/lists/${list.id}`}
                    className="block rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {cardContent}
                  </Link>
                );
              }
              return cardContent;
            }}
          />
        </div>
      </section>

      {/* Trending with pill tabs + 3-column grid + pagination dots */}
      <section className="container-reel section-gap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="type-section text-text">Trending now</h2>

          <div
            role="tablist"
            aria-label="Filter trending titles"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1"
          >
            {(
              [
                { key: "all", label: "All" },
                { key: "movie", label: "Movies" },
                { key: "tv", label: "Series" },
              ] as const
            ).map((tab) => {
              const active = trendingFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTrendingFilter(tab.key);
                    setTrendingPage(0);
                  }}
                  className={cn(
                    "min-h-[40px] rounded-full px-4 text-sm font-medium transition-colors",
                    active
                      ? "bg-solid text-on-solid"
                      : "text-muted hover:text-text",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="mt-8 overflow-hidden"
          onTouchStart={(event) =>
            setTrendingTouchStart(event.touches[0]?.clientX ?? null)
          }
          onTouchEnd={(event) => {
            if (trendingTouchStart === null) return;
            const endX = event.changedTouches[0]?.clientX ?? trendingTouchStart;
            const delta = endX - trendingTouchStart;
            if (Math.abs(delta) > 40) goTrendingPage(delta < 0 ? 1 : -1);
            setTrendingTouchStart(null);
          }}
        >
          <motion.div
            key={trendingFilter}
            initial={false}
            animate={{ x: `-${safePage * 100}%` }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", stiffness: 260, damping: 32, mass: 0.9 }
            }
            className="flex will-change-transform"
          >
            {trendingPages.map((pageItems, pageIdx) => (
              <div
                key={pageIdx}
                aria-hidden={pageIdx !== safePage}
                className="grid w-full shrink-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {pageItems.map((title) => {
                  const progress = getTitleProgress(snapshot, title);
                  const tracking = getTitleTracking(snapshot, title.id);
                  return (
                    <PosterCard
                      key={title.id}
                      title={title}
                      progress={progress}
                      favorite={tracking?.favorite ?? false}
                      onFavorite={(t) => void toggleFavorite(t.id)}
                      badge={title.type === "movie" ? "Film" : "Series"}
                    />
                  );
                })}
              </div>
            ))}
          </motion.div>
        </div>

        {totalPages > 1 ? (
          <div
            className="mt-8 flex items-center justify-center gap-3"
            aria-label="Trending pages"
          >
            <button
              type="button"
              onClick={() => goTrendingPage(-1)}
              aria-label="Previous trending page"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
            >
              <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const active = idx === safePage;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTrendingPage(idx)}
                    aria-label={`Show page ${idx + 1} of ${totalPages}`}
                    aria-current={active ? "true" : undefined}
                    className="grid h-11 w-9 place-items-center rounded-full transition-colors hover:bg-surface"
                  >
                    <span
                      className={cn(
                        "block h-2.5 rounded-full transition-all duration-200",
                        active ? "w-7 bg-solid" : "w-2.5 bg-line",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goTrendingPage(1)}
              aria-label="Next trending page"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
            >
              <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </section>

      {/* Milestone band */}
      <section className="section-gap" aria-label="Milestones ticker">
        <MarqueeBand words={marqueeWords} />
      </section>
    </div>
  );
}

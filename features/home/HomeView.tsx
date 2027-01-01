"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { ArrowButton } from "@/components/signature/ArrowButton";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { MarqueeBand } from "@/components/signature/MarqueeBand";
import { PosterCard } from "@/components/signature/PosterCard";
import { StaggeredHeadline } from "@/components/signature/StaggeredHeadline";
import { TiltedCarousel } from "@/components/signature/TiltedCarousel";
import { HeroSlideshow, type HeroSlideEntry } from "@/features/home/HeroSlideshow";
import { ContinueWatchingIcon, WatchlistsIcon } from "@/components/empty-state-icons";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ListIcon } from "@/components/lists/ListIcon";
import { listAccentClassName, listSwatchClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getContinueWatching,
  getFavoriteTitles,
  getLatestTitles,
  getListCoverage,
  getListTitles,
  getNearestDeadline,
  getTitleProgress,
  getTitleTracking,
  getTonightsPicks,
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
  const [isTrendingPaused, setIsTrendingPaused] = useState(false);
  const [trendingTouchStart, setTrendingTouchStart] = useState<number | null>(
    null,
  );
  const [pickIndex, setPickIndex] = useState(0);
  const [pickDirection, setPickDirection] = useState<1 | -1>(1);
  const [isPickPaused, setIsPickPaused] = useState(false);
  const [pickTouchStart, setPickTouchStart] = useState<number | null>(null);
  const [continueRef] = useEmblaCarousel({
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });
  const [favoritesRef] = useEmblaCarousel({
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });

  const trendingItems = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.titles
      .filter(
        (t) =>
          typeof t.trending_rank === "number" &&
          (trendingFilter === "all" || t.type === trendingFilter),
      )
      .sort((a, b) => (a.trending_rank ?? 999) - (b.trending_rank ?? 999))
      .slice(0, 12);
  }, [snapshot, trendingFilter]);

  const tonightsPicks = useMemo(
    () => (snapshot ? getTonightsPicks(snapshot, 5) : []),
    [snapshot],
  );

  const favoriteTitles = useMemo(
    () => (snapshot ? getFavoriteTitles(snapshot) : []),
    [snapshot],
  );

  const trendingPageSize = 3;
  const trendingTotalPages = Math.max(
    1,
    Math.ceil(trendingItems.length / trendingPageSize),
  );

  useEffect(() => {
    if (trendingTotalPages <= 1 || isTrendingPaused || reduce) return;
    const timer = window.setInterval(() => {
      setTrendingPage((current) => (current + 1) % trendingTotalPages);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [trendingTotalPages, isTrendingPaused, reduce]);

  useEffect(() => {
    if (tonightsPicks.length <= 1 || isPickPaused || reduce) return;
    const timer = window.setInterval(() => {
      setPickDirection(1);
      setPickIndex((current) => (current + 1) % tonightsPicks.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [tonightsPicks.length, isPickPaused, reduce]);

  if (loading) return <SplashScreen />;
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
  const heroMode = continueWatching.length > 0 ? "ongoing" : "latest";
  const heroSlides =
    heroMode === "ongoing" ? continueWatching : getLatestTitles(snapshot, 6);

  const safePickIndex =
    tonightsPicks.length > 0 ? Math.min(pickIndex, tonightsPicks.length - 1) : 0;
  const tonightsPick = tonightsPicks[safePickIndex] ?? null;
  const goPick = (dir: -1 | 1) => {
    if (tonightsPicks.length <= 1) return;
    setPickDirection(dir);
    setPickIndex(
      (current) => (current + dir + tonightsPicks.length) % tonightsPicks.length,
    );
  };
  const nearestDeadline = getNearestDeadline(snapshot);
  const totalMinutes = getTotalWatchedMinutes(snapshot);
  const streakDays = getWatchStreakDays(snapshot);

  const pageSize = trendingPageSize;
  const totalPages = trendingTotalPages;
  const safePage = Math.min(trendingPage, totalPages - 1);
  const trendingPages = Array.from({ length: totalPages }, (_, pageIdx) =>
    trendingItems.slice(pageIdx * pageSize, pageIdx * pageSize + pageSize),
  );
  const goTrendingPage = (direction: -1 | 1) => {
    setTrendingPage((current) => (current + direction + totalPages) % totalPages);
  };

  const handleHeroNextEpisode = async (entry: HeroSlideEntry) => {
    const nextEp = entry.progress.nextEpisode;
    if (!nextEp) return;
    try {
      await toggleEpisodeWatched(entry.title.id, nextEp.id);
      toast.success(
        `Marked S${nextEp.season_number}E${nextEp.episode_number} “${nextEp.name}” watched`,
      );
    } catch {
      toast.error("Could not update episode progress.");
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
          {/* Ongoing / latest slideshow card (top on mobile, right on desktop) */}
          <div className="order-1 lg:order-2">
            <HeroSlideshow
              slides={heroSlides}
              mode={heroMode}
              onWatchNextEpisode={(entry) => void handleHeroNextEpisode(entry)}
            />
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
          {/* Tonight's pick (tint, sliding high-rated recent series) */}
          <div
            className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-tint p-6 text-text lg:col-span-2"
            role="region"
            aria-roledescription="carousel"
            aria-label="Tonight's picks"
            onMouseEnter={() => setIsPickPaused(true)}
            onMouseLeave={() => setIsPickPaused(false)}
            onFocusCapture={() => setIsPickPaused(true)}
            onBlurCapture={() => setIsPickPaused(false)}
            onTouchStart={(event) =>
              setPickTouchStart(event.touches[0]?.clientX ?? null)
            }
            onTouchEnd={(event) => {
              if (pickTouchStart === null) return;
              const endX = event.changedTouches[0]?.clientX ?? pickTouchStart;
              const delta = endX - pickTouchStart;
              if (Math.abs(delta) > 40) goPick(delta < 0 ? 1 : -1);
              setPickTouchStart(null);
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium text-tint-muted">
                Tonight’s pick
              </p>
              {tonightsPicks.length > 1 ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goPick(-1)}
                    aria-label="Previous pick"
                    className="grid h-8 w-8 place-items-center rounded-full border border-tint-muted/25 text-text transition-colors hover:bg-bg/40"
                  >
                    <ChevronLeft size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goPick(1)}
                    aria-label="Next pick"
                    className="grid h-8 w-8 place-items-center rounded-full border border-tint-muted/25 text-text transition-colors hover:bg-bg/40"
                  >
                    <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>

            {tonightsPick ? (
              <div className="relative mt-3 flex-1 overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout" custom={pickDirection}>
                  <motion.div
                    key={tonightsPick.title.id}
                    custom={pickDirection}
                    initial={
                      reduce
                        ? false
                        : { x: pickDirection > 0 ? "100%" : "-100%" }
                    }
                    animate={{ x: "0%" }}
                    exit={
                      reduce
                        ? undefined
                        : { x: pickDirection > 0 ? "-100%" : "100%" }
                    }
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            type: "tween",
                            duration: 0.42,
                            ease: [0.22, 1, 0.36, 1],
                          }
                    }
                    className="flex h-full flex-col justify-between will-change-transform"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="line-clamp-2 font-display text-3xl leading-tight sm:text-4xl">
                          {tonightsPick.title.name}
                        </h2>
                        <p className="mt-2 max-w-sm text-sm text-tint-muted">
                          {tonightsPick.reason}
                        </p>
                      </div>
                      <PosterArtwork
                        title={tonightsPick.title}
                        size="w185"
                        className="h-28 w-20 shrink-0 rounded-[12px]"
                      />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 type-small font-medium text-text">
                          <Star
                            size={13}
                            className="fill-star text-star"
                            aria-hidden="true"
                          />
                          {tonightsPick.title.rating.toFixed(1)} ·{" "}
                          {tonightsPick.title.genres[0]}
                        </span>
                        {tonightsPicks.length > 1 ? (
                          <div
                            className="flex items-center gap-1"
                            aria-label="Pick indicators"
                          >
                            {tonightsPicks.map((item, idx) => {
                              const active = idx === safePickIndex;
                              return (
                                <button
                                  key={item.title.id}
                                  type="button"
                                  onClick={() => {
                                    if (idx === safePickIndex) return;
                                    setPickDirection(idx > safePickIndex ? 1 : -1);
                                    setPickIndex(idx);
                                  }}
                                  aria-label={`Show pick ${idx + 1}: ${item.title.name}`}
                                  aria-current={active ? "true" : undefined}
                                  className="grid h-6 place-items-center px-0.5"
                                >
                                  <span
                                    className={cn(
                                      "block h-1.5 rounded-full transition-all duration-200",
                                      active
                                        ? "w-5 bg-text"
                                        : "w-1.5 bg-tint-muted/40",
                                    )}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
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
                  </motion.div>
                </AnimatePresence>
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
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl leading-none tabular-nums">
                  {streakDays}
                </span>
                <span className="type-small opacity-90">
                  {streakDays === 1 ? "day" : "days"}
                </span>
              </div>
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
              icon={<ContinueWatchingIcon className="text-text" />}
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

      {/* Your favorites (only shown when at least one title is hearted) */}
      {favoriteTitles.length > 0 ? (
        <section className="container-reel section-gap">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="type-section text-text">Your favorites</h2>
            <ArrowButton label="View all" href="/lists/favorites" />
          </div>

          {/* Swipeable Embla row on small screens */}
          <div className="mt-8 md:hidden" ref={favoritesRef}>
            <div className="flex gap-4">
              {favoriteTitles.slice(0, 8).map((title) => (
                <div key={title.id} className="min-w-0 shrink-0 basis-[76%]">
                  <PosterCard
                    title={title}
                    progress={getTitleProgress(snapshot, title)}
                    favorite
                    onFavorite={(t) => void toggleFavorite(t.id)}
                    badge={title.type === "movie" ? "Film" : "Series"}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Clean 4-column grid on desktop */}
          <div className="mt-8 hidden grid-cols-2 gap-4 md:grid lg:grid-cols-4">
            {favoriteTitles.slice(0, 4).map((title) => (
              <PosterCard
                key={title.id}
                title={title}
                progress={getTitleProgress(snapshot, title)}
                favorite
                onFavorite={(t) => void toggleFavorite(t.id)}
                badge={title.type === "movie" ? "Film" : "Series"}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Your lists (Tilted carousel) */}
      <section className="container-reel section-gap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="type-section text-text">Your lists</h2>
          <ArrowButton label="Manage lists" href="/lists" />
        </div>

        <div className="mt-8">
          {snapshot.watchlists.length === 0 ? (
            <EmptyState
              icon={<WatchlistsIcon className="text-text" />}
              title="No watchlists yet"
              description="Create your first list to organize movies and series you want to watch."
              actionLabel="Create a list"
              actionHref="/lists"
            />
          ) : (
            <TiltedCarousel
              label="Your watchlists"
              items={snapshot.watchlists}
              renderItem={(list, isCenter) => {
                const titles = getListTitles(snapshot, list.id);
                const cover = titles[0];
                const coverage = getListCoverage(snapshot, list.id);
                const cardContent = (
                  <div
                    className={cn(
                      listAccentClassName(list.color),
                      "list-card-accent rounded-[24px] border bg-surface p-2.5 transition-colors",
                    )}
                  >
                    {cover ? (
                      <PosterArtwork
                        title={cover}
                        size="w500"
                        className="aspect-[4/5] w-full rounded-[16px]"
                      >
                        <div className="flex items-center justify-between p-3.5">
                          <span
                            className="poster-badge grid h-11 w-11 place-items-center rounded-full border border-line/70 shadow-sm"
                            aria-hidden="true"
                          >
                            <ListIcon
                              icon={list.emoji}
                              className="h-8 w-8"
                            />
                          </span>
                          <span className="poster-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold tabular-nums">
                            <span
                              aria-hidden="true"
                              className="list-badge-dot h-2 w-2 rounded-full"
                            />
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
                      </PosterArtwork>
                    ) : (
                      <div
                        className={cn(
                          listSwatchClassName(list.color),
                          "relative aspect-[4/5] w-full rounded-[16px]",
                        )}
                      >
                        <div className="flex items-center justify-between p-3.5">
                          <span
                            className="poster-badge grid h-11 w-11 place-items-center rounded-full border border-line/70 shadow-sm"
                            aria-hidden="true"
                          >
                            <ListIcon
                              icon={list.emoji}
                              className="h-8 w-8"
                            />
                          </span>
                          <span className="poster-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold tabular-nums">
                            <span
                              aria-hidden="true"
                              className="list-badge-dot h-2 w-2 rounded-full"
                            />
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
                    )}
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
          )}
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
          onMouseEnter={() => setIsTrendingPaused(true)}
          onMouseLeave={() => setIsTrendingPaused(false)}
          onFocusCapture={() => setIsTrendingPaused(true)}
          onBlurCapture={() => setIsTrendingPaused(false)}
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
                inert={pageIdx !== safePage ? true : undefined}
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
                      showGenres
                      hideAction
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

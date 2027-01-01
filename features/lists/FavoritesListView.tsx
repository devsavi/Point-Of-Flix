"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import { NoMatchFoundIcon } from "@/components/empty-state-icons";
import { PosterCard } from "@/components/signature/PosterCard";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { listAccentClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getFavoriteTitles,
  getFavoritesCoverage,
  getTitleProgress,
} from "@/lib/library/selectors";
import { cn, formatRuntime, pluralize } from "@/lib/utils";

type ItemFilter = "all" | "movie" | "tv" | "unwatched" | "done";

const FILTER_OPTIONS: ReadonlyArray<{ id: ItemFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "movie", label: "Movies" },
  { id: "tv", label: "Series" },
  { id: "unwatched", label: "Unwatched" },
  { id: "done", label: "Done" },
];

export function FavoritesListView() {
  const { snapshot, loading, error, reload, toggleFavorite } = useLibrary();
  const [filter, setFilter] = useState<ItemFilter>("all");

  const allTitles = useMemo(
    () => (snapshot ? getFavoriteTitles(snapshot) : []),
    [snapshot],
  );

  const filteredTitles = useMemo(() => {
    if (!snapshot) return [];
    return allTitles.filter((title) => {
      const progress = getTitleProgress(snapshot, title);
      if (filter === "movie") return title.type === "movie";
      if (filter === "tv") return title.type === "tv";
      if (filter === "unwatched") return progress.percent === 0;
      if (filter === "done") return progress.percent === 100;
      return true;
    });
  }, [snapshot, allTitles, filter]);

  if (loading) return <SplashScreen />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load your favorites."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  const coverage = getFavoritesCoverage(snapshot);
  const cover = allTitles[0];

  return (
    <div className="container-reel py-10 md:py-14">
      <Link
        href="/lists"
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-text"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to lists
      </Link>

      {/* Header card matching ListDetailView */}
      <section
        className={cn(
          listAccentClassName("crimson"),
          "list-header-accent mt-4 overflow-hidden rounded-[24px] border bg-surface p-6 sm:p-8",
        )}
      >
        <div className="grid gap-6 md:grid-cols-[1fr_240px] md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line/70 bg-bg shadow-sm"
              >
                <Heart
                  size={22}
                  strokeWidth={2}
                  className="fill-red-500 text-red-500"
                />
              </span>
              <Badge variant="outline">Smart list</Badge>
            </div>

            <h1 className="type-section mt-4 text-text">Favorites</h1>
            <p className="mt-2 max-w-xl text-base text-muted">
              Every movie and series you heart across Discover, Home, Lists, or
              title pages appears here automatically.
            </p>

            <div className="mt-6 max-w-md space-y-2">
              <div className="flex items-center justify-between type-small text-muted">
                <span>{pluralize(coverage.titleCount, "title")}</span>
                <span className="tabular-nums">
                  {coverage.percent}% watched ·{" "}
                  {formatRuntime(coverage.remainingMinutes)} left
                </span>
              </div>
              <Progress
                value={coverage.percent}
                indicatorClassName="list-progress-indicator"
              />
            </div>
          </div>

          {cover ? (
            <PosterArtwork
              title={cover}
              variant="backdrop"
              size="w780"
              className="hidden aspect-[16/10] w-full rounded-[16px] md:block"
            />
          ) : (
            <div
              aria-hidden="true"
              className="list-thumb-empty hidden aspect-[16/10] w-full place-items-center rounded-[16px] border border-dashed md:grid"
            >
              <Heart
                size={28}
                className="text-red-500/60"
                strokeWidth={1.6}
              />
            </div>
          )}
        </div>
      </section>

      {/* Filters */}
      {allTitles.length > 0 ? (
        <div className="mt-8 flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={cn(
                  "h-10 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors",
                  active
                    ? "border-transparent bg-solid text-on-solid"
                    : "border-line bg-bg text-text hover:bg-surface",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Grid / Empty states */}
      <div className="mt-6">
        {allTitles.length === 0 ? (
          <EmptyState
            icon={<Heart size={28} className="text-red-500" aria-hidden="true" />}
            title="No favorites yet"
            description="Tap the heart icon on any movie or series to save it here."
            actionLabel="Browse Discover"
            actionHref="/discover"
          />
        ) : filteredTitles.length === 0 ? (
          <EmptyState
            icon={<NoMatchFoundIcon className="text-text" />}
            title="No matches for this filter"
            description="Try switching back to All to see every favorited title."
            actionLabel="Show all favorites"
            onAction={() => setFilter("all")}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filteredTitles.map((title) => (
              <PosterCard
                key={title.id}
                title={title}
                progress={getTitleProgress(snapshot, title)}
                favorite
                onFavorite={(t) => void toggleFavorite(t.id)}
                badge={title.type === "movie" ? "Film" : "Series"}
                showGenres
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

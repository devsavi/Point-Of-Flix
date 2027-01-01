"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { WatchlistsIcon } from "@/components/empty-state-icons";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ListIcon } from "@/components/lists/ListIcon";
import { ListFormDialog } from "@/features/lists/ListFormDialog";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { listAccentClassName, listSwatchClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import { getListCoverage, getListTitles } from "@/lib/library/selectors";
import type { Watchlist } from "@/lib/library/types";
import { cn, formatRuntime, pluralize } from "@/lib/utils";

export function ListsView() {
  const { snapshot, loading, error, reload } = useLibrary();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Watchlist | null>(null);

  if (loading) return <SplashScreen />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load your lists."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  return (
    <div className="container-reel py-10 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="type-section text-text">Your lists</h1>
          <p className="mt-3 text-base text-muted">
            Organize films and series by mood, rank favorites, track total
            coverage, and share curated shelves.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus size={16} aria-hidden="true" />
          New list
        </Button>
      </header>

      {snapshot.watchlists.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<WatchlistsIcon className="text-text" />}
            title="No watchlists yet"
            description="Create your first list to start grouping movies and TV shows."
            actionLabel="Create a list"
            onAction={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          />
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {snapshot.watchlists.map((list) => {
            const titles = getListTitles(snapshot, list.id);
            const coverage = getListCoverage(snapshot, list.id);
            const cover = titles[0];
            const thumbs = [titles[1], titles[2], titles[3]];

            return (
              <article
                key={list.id}
                className={cn(
                  listAccentClassName(list.color),
                  "list-card-accent group flex flex-col rounded-[24px] border bg-surface p-3 transition-colors",
                )}
              >
                <Link
                    href={`/lists/${list.id}`}
                    className="block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {/* 1 large cover above 3 small thumbnails */}
                    <div className="space-y-2">
                      {cover ? (
                        <PosterArtwork
                          title={cover}
                          variant="backdrop"
                          size="w780"
                          className="relative aspect-[16/10] w-full rounded-[16px]"
                        >
                          <span
                            aria-hidden="true"
                            className="poster-badge absolute left-3 top-3 grid h-11 w-11 place-items-center rounded-full border border-line/70 shadow-sm"
                          >
                            <ListIcon icon={list.emoji} className="h-8 w-8" />
                          </span>
                          <span className="poster-badge absolute right-3 top-3 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums">
                            {coverage.percent}%
                          </span>
                        </PosterArtwork>
                      ) : (
                        <div
                          className={cn(
                            listSwatchClassName(list.color),
                            "relative aspect-[16/10] w-full rounded-[16px]",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="poster-badge absolute left-3 top-3 grid h-11 w-11 place-items-center rounded-full border border-line/70 shadow-sm"
                          >
                            <ListIcon icon={list.emoji} className="h-8 w-8" />
                          </span>
                          <span className="poster-badge absolute right-3 top-3 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums">
                            {coverage.percent}%
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2">
                        {thumbs.map((thumb, idx) =>
                          thumb ? (
                            <PosterArtwork
                              key={thumb.id}
                              title={thumb}
                              variant="backdrop"
                              size="w780"
                              className="aspect-[4/3] w-full rounded-[10px]"
                            />
                          ) : (
                            <div
                              key={`${list.id}-empty-${idx}`}
                              className="list-thumb-empty aspect-[4/3] w-full rounded-[10px] border border-dashed"
                              aria-hidden="true"
                            />
                          ),
                        )}
                      </div>
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/lists/${list.id}`}
                        className="font-display text-2xl leading-tight text-text hover:underline"
                      >
                        {list.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(list);
                          setDialogOpen(true);
                        }}
                        aria-label={`Edit ${list.name}`}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-bg/80"
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                    </div>

                    {list.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted">
                        {list.description}
                      </p>
                    ) : null}

                    <div className="mt-auto pt-4 space-y-2">
                      <div className="flex items-center justify-between type-small text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="list-badge-dot h-2 w-2 rounded-full"
                          />
                          {pluralize(coverage.titleCount, "title")}
                        </span>
                        <span className="tabular-nums">
                          {formatRuntime(coverage.remainingMinutes)} left
                        </span>
                      </div>
                    <Progress
                      value={coverage.percent}
                      indicatorClassName="list-progress-indicator"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ListFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingList={editing}
      />
    </div>
  );
}

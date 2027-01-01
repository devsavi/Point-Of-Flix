"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Reorder } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  GripVertical,
  LayoutGrid,
  ListOrdered,
  Pencil,
  Share2,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PosterCard } from "@/components/signature/PosterCard";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ListIcon } from "@/components/lists/ListIcon";
import { NoMatchFoundIcon } from "@/components/empty-state-icons";
import { ListFormDialog } from "@/features/lists/ListFormDialog";
import { PlanDialog } from "@/features/planner/PlanDialog";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { listAccentClassName, listSwatchClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getListCoverage,
  getListTitles,
  getTitleProgress,
  getTitleTracking,
} from "@/lib/library/selectors";
import { cn, formatRuntime, pluralize } from "@/lib/utils";

type ItemFilter = "all" | "movie" | "tv" | "unwatched" | "done";

export function ListDetailView({ id }: { id: string }) {
  const router = useRouter();
  const {
    snapshot,
    loading,
    error,
    reload,
    reorderListItems,
    setTitleInList,
    deleteWatchlist,
    toggleFavorite,
  } = useLibrary();

  const [viewMode, setViewMode] = useState<"grid" | "ranked">("ranked");
  const [filter, setFilter] = useState<ItemFilter>("all");
  const [editOpen, setEditOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const list = useMemo(
    () => snapshot?.watchlists.find((w) => w.id === id) ?? null,
    [snapshot, id],
  );

  const allTitles = useMemo(
    () => (snapshot && list ? getListTitles(snapshot, list.id) : []),
    [snapshot, list],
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
          message={error ?? "Could not load this list."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  if (!list) {
    return (
      <div className="container-reel py-14">
        <EmptyState
          title="List not found"
          description="This list may have been deleted."
          actionLabel="Back to Lists"
          actionHref="/lists"
        />
      </div>
    );
  }

  const coverage = getListCoverage(snapshot, list.id);

  const handleReorder = (orderedIds: string[]) => {
    void reorderListItems(list.id, orderedIds);
  };

  const moveItem = (titleId: string, delta: -1 | 1) => {
    const ids = allTitles.map((t) => t.id);
    const idx = ids.indexOf(titleId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= ids.length) return;
    const copy = [...ids];
    const [moved] = copy.splice(idx, 1);
    if (!moved) return;
    copy.splice(nextIdx, 0, moved);
    void reorderListItems(list.id, copy);
  };

  const handleDeleteList = async () => {
    await deleteWatchlist(list.id);
    toast.success(`Deleted “${list.name}”`);
    router.push("/lists");
  };

  const canReorder = filter === "all";

  return (
    <div className={cn("container-reel py-8 md:py-12", listAccentClassName(list.color))}>
      <div className="mb-6">
        <Link
          href="/lists"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-4 text-sm font-medium text-text transition-colors hover:bg-surface"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          All lists
        </Link>
      </div>

      {/* Header block */}
      <section className="list-header-accent rounded-[24px] border bg-surface p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-bg shadow-sm"
              >
                <ListIcon icon={list.emoji} className="h-10 w-12" />
              </span>
              <Badge variant="outline" className="gap-1.5">
                <span
                  aria-hidden="true"
                  className="list-badge-dot h-2 w-2 rounded-full"
                />
                {pluralize(coverage.titleCount, "title")}
              </Badge>
            </div>
            <h1 className="mt-4 type-section text-text">{list.name}</h1>
            {list.description ? (
              <p className="mt-3 text-base text-muted">{list.description}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button type="button" onClick={() => setPlanOpen(true)}>
              <CalendarClock size={16} aria-hidden="true" />
              Set a deadline
            </Button>
            <Button asChild variant="outline">
              <Link href={`/share?list=${list.id}`}>
                <Share2 size={16} aria-hidden="true" />
                Share
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Edit ${list.name}`}
              onClick={() => setEditOpen(true)}
            >
              <Pencil size={16} aria-hidden="true" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Delete ${list.name}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete “{list.name}”?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes the list and its {pluralize(coverage.titleCount, "item")}{" "}
                    along with any plans tied directly to it. Your watched
                    history and notes stay intact.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void handleDeleteList()}>
                    Delete list
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Coverage bar */}
        <div className="mt-8 border-t border-line pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="type-small text-muted">Total coverage</p>
              <p className="font-display text-4xl tabular-nums text-text">
                {coverage.percent}%
              </p>
            </div>
            <div className="flex flex-wrap gap-6 type-small text-muted">
              <span>
                <strong className="text-text tabular-nums">
                  {coverage.watchedUnits}/{coverage.totalUnits}
                </strong>{" "}
                watched
              </span>
              <span>
                <strong className="text-text tabular-nums">
                  {coverage.completedTitles}/{coverage.titleCount}
                </strong>{" "}
                titles finished
              </span>
              <span>
                <strong className="text-text tabular-nums">
                  {formatRuntime(coverage.remainingMinutes)}
                </strong>{" "}
                left
              </span>
            </div>
          </div>
          <Progress
            value={coverage.percent}
            indicatorClassName="list-progress-indicator"
            className="mt-4 h-2.5"
          />
        </div>
      </section>

      {/* Filters & view toggle */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter list items"
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-line bg-surface p-1"
        >
          {(
            [
              { key: "all", label: "All" },
              { key: "movie", label: "Movies" },
              { key: "tv", label: "Series" },
              { key: "unwatched", label: "Unwatched" },
              { key: "done", label: "Done" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "min-h-[40px] rounded-full px-3.5 text-sm font-medium transition-colors",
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

        <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1">
          <button
            type="button"
            onClick={() => setViewMode("ranked")}
            aria-pressed={viewMode === "ranked"}
            className={cn(
              "inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors",
              viewMode === "ranked"
                ? "bg-solid text-on-solid"
                : "text-muted hover:text-text",
            )}
          >
            <ListOrdered size={15} aria-hidden="true" />
            Ranked
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-pressed={viewMode === "grid"}
            className={cn(
              "inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors",
              viewMode === "grid"
                ? "bg-solid text-on-solid"
                : "text-muted hover:text-text",
            )}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            Grid
          </button>
        </div>
      </div>

      {/* Items */}
      <div className="mt-6">
        {allTitles.length === 0 ? (
          <EmptyState
            icon={<NoMatchFoundIcon className="text-text" />}
            title="This list is empty"
            description="Head to Discover to add movies or series into this shelf."
            actionLabel="Discover"
            actionHref="/discover"
          />
        ) : filteredTitles.length === 0 ? (
          <EmptyState
            title="No items match this filter"
            description="Switch back to All to see every item in the list."
            actionLabel="Show all"
            onAction={() => setFilter("all")}
          />
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filteredTitles.map((title) => {
              const progress = getTitleProgress(snapshot, title);
              const tracking = getTitleTracking(snapshot, title.id);
              return (
                <PosterCard
                  key={title.id}
                  title={title}
                  progress={progress}
                  favorite={tracking?.favorite ?? false}
                  onFavorite={(t) => void toggleFavorite(t.id)}
                  actionLabel="Remove from list"
                  onAction={() =>
                    setPendingRemoval({ id: title.id, name: title.name })
                  }
                />
              );
            })}
          </div>
        ) : (
          <div>
            {canReorder ? (
              <p className="mb-3 type-small text-muted">
                Drag rows to reorder your ranking, or use the up and down arrow
                buttons.
              </p>
            ) : (
              <p className="mb-3 type-small text-muted">
                Switch filter to “All” to drag and reorder items.
              </p>
            )}

            <Reorder.Group
              axis="y"
              values={allTitles.map((t) => t.id)}
              onReorder={canReorder ? handleReorder : () => {}}
              className="space-y-3"
            >
              {filteredTitles.map((title, visibleIdx) => {
                const rank = allTitles.findIndex((t) => t.id === title.id) + 1;
                const progress = getTitleProgress(snapshot, title);
                const href =
                  title.type === "movie"
                    ? `/movie/${title.id}`
                    : `/tv/${title.id}`;

                return (
                  <Reorder.Item
                    key={title.id}
                    value={title.id}
                    dragListener={canReorder}
                    className={cn(
                      "flex flex-wrap items-center gap-3 rounded-[18px] border border-line bg-surface p-3 sm:flex-nowrap sm:gap-4",
                      canReorder && "cursor-grab active:cursor-grabbing",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {canReorder ? (
                        <GripVertical
                          size={18}
                          className="shrink-0 text-muted"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span className="w-8 font-display text-2xl tabular-nums text-text">
                        {String(rank).padStart(2, "0")}
                      </span>
                    </div>

                    <Link href={href} className="shrink-0">
                      <PosterArtwork
                        title={title}
                        size="w185"
                        className="h-20 w-14 rounded-[10px]"
                        ariaLabel={`Poster for ${title.name}`}
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={href}
                        className="truncate text-base font-semibold text-text hover:underline"
                      >
                        {title.name}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 type-small text-muted">
                        <span>{title.type === "movie" ? "Movie" : "Series"}</span>
                        <span aria-hidden="true">·</span>
                        <span>{title.year}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Star
                            size={12}
                            className="fill-star text-star"
                            aria-hidden="true"
                          />
                          {title.rating.toFixed(1)}
                        </span>
                      </p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <Progress
                          value={progress.percent}
                          indicatorClassName="list-progress-indicator"
                          className="h-1.5 max-w-[200px]"
                        />
                        <span className="type-small tabular-nums text-muted">
                          {progress.watched}/{progress.total}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      {canReorder ? (
                        <>
                          <button
                            type="button"
                            onClick={() => moveItem(title.id, -1)}
                            disabled={visibleIdx === 0}
                            aria-label={`Move ${title.name} up`}
                            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface disabled:opacity-35"
                          >
                            <ArrowUp size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(title.id, 1)}
                            disabled={visibleIdx === filteredTitles.length - 1}
                            aria-label={`Move ${title.name} down`}
                            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface disabled:opacity-35"
                          >
                            <ArrowDown size={15} aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          setPendingRemoval({ id: title.id, name: title.name })
                        }
                        aria-label={`Remove ${title.name} from ${list.name}`}
                        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:border-status-danger hover:text-status-danger"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
          </div>
        )}
      </div>

      {allTitles.length > 0 ? (
        <div className="mt-8 flex justify-center">
          <Button asChild>
            <Link href="/discover">Discover</Link>
          </Button>
        </div>
      ) : null}

      <AlertDialog
        open={pendingRemoval !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRemoval(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove “{pendingRemoval?.name}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes “{pendingRemoval?.name}” from “{list.name}”. Your
              watched history and notes stay intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingRemoval) return;
                const removed = pendingRemoval;
                setPendingRemoval(null);
                void setTitleInList(list.id, removed.id, false);
                toast.success(`Removed “${removed.name}”`);
              }}
            >
              Remove from list
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ListFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingList={list}
      />
      <PlanDialog
        open={planOpen}
        onOpenChange={setPlanOpen}
        defaultTargetType="list"
        defaultTargetId={list.id}
        defaultLabel={`Finish ${list.name}`}
      />
    </div>
  );
}

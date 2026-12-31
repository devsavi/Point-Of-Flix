"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Heart,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  PageSkeleton,
} from "@/components/shell/LibraryStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { AddToListPopover } from "@/features/discover/AddToListPopover";
import { PlanDialog } from "@/features/planner/PlanDialog";
import { posterClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getListTitlesContaining,
  getTitleProgress,
  getTitleTracking,
} from "@/lib/library/selectors";
import {
  cn,
  formatFullDate,
  formatRuntime,
  pluralize,
} from "@/lib/utils";

export function TitleDetailView({
  id,
  expectedType,
}: {
  id: string;
  expectedType: "movie" | "tv";
}) {
  const {
    snapshot,
    loading,
    error,
    reload,
    toggleFavorite,
    toggleEpisodeWatched,
    markSeasonWatched,
    markMovieWatched,
    createNote,
    deleteNote,
  } = useLibrary();

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [noteBody, setNoteBody] = useState("");
  const [noteEpRef, setNoteEpRef] = useState("");
  const [noteSpoiler, setNoteSpoiler] = useState(false);
  const [revealedNotes, setRevealedNotes] = useState<Set<string>>(new Set());
  const [planOpen, setPlanOpen] = useState(false);

  const title = useMemo(() => {
    if (!snapshot) return null;
    return snapshot.titles.find((t) => t.id === id) ?? null;
  }, [snapshot, id]);

  if (loading) return <PageSkeleton />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load this title."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  if (!title) {
    return (
      <div className="container-reel py-14">
        <EmptyState
          title="Title not found"
          description="This title may have been removed or the link is out of date."
          actionLabel="Back to Discover"
          actionHref="/discover"
        />
      </div>
    );
  }

  const progress = getTitleProgress(snapshot, title);
  const tracking = getTitleTracking(snapshot, title.id);
  const watchedSet = new Set(tracking?.watched_episode_ids ?? []);
  const listsContaining = getListTitlesContaining(snapshot, title.id);
  const notes = snapshot.notes.filter((n) => n.title_id === title.id);

  const seasons = title.seasons ?? [];
  const currentSeason =
    seasons.find((s) => s.season_number === selectedSeason) ?? seasons[0];
  const seasonAllWatched =
    currentSeason &&
    currentSeason.episodes.length > 0 &&
    currentSeason.episodes.every((ep) => watchedSet.has(ep.id));

  const toggleReveal = (noteId: string) => {
    setRevealedNotes((prev) => {
      const next = new Set(prev);
      if (next.has(noteId)) next.delete(noteId);
      else next.add(noteId);
      return next;
    });
  };

  const handleAddNote = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!noteBody.trim()) return;
    await createNote({
      title_id: title.id,
      body: noteBody,
      spoiler: noteSpoiler,
      episode_ref: noteEpRef || undefined,
    });
    setNoteBody("");
    setNoteEpRef("");
    setNoteSpoiler(false);
    toast.success("Note saved");
  };

  const isMovie = title.type === "movie";

  return (
    <div className="container-reel py-8 md:py-12">
      <div className="mb-6">
        <Link
          href="/discover"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-4 text-sm font-medium text-text transition-colors hover:bg-surface"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to {expectedType === "movie" ? "movies" : "series"}
        </Link>
      </div>

      {/* Split hero */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="surface">
                {isMovie ? "Movie" : "Series"}
              </Badge>
              <Badge variant="outline">{title.status}</Badge>
              {title.genres.map((genre) => (
                <Badge key={genre} variant="tint">
                  {genre}
                </Badge>
              ))}
            </div>

            <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,4.75rem)] leading-[0.98] text-text">
              {title.name}
            </h1>
            <p className="mt-3 text-lg text-muted">{title.tagline}</p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Star
                  size={15}
                  className="fill-accent text-accent"
                  aria-hidden="true"
                />
                <span className="tabular-nums">{title.rating.toFixed(1)}</span>
                <span className="font-normal text-muted">/ 10</span>
              </span>
              <span className="tabular-nums">{title.year}</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} className="text-muted" aria-hidden="true" />
                {isMovie
                  ? formatRuntime(title.runtime)
                  : `~${title.runtime}m per episode`}
              </span>
              <span className="text-muted">
                {isMovie ? "Directed by" : "Created by"}{" "}
                <strong className="font-medium text-text">
                  {title.director_or_creator}
                </strong>
              </span>
            </div>
          </div>

          <div className="mt-8 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between type-small">
                <span className="text-muted">Watch progress</span>
                <span className="font-semibold tabular-nums text-text">
                  {progress.watched}/{progress.total} ({progress.percent}%)
                </span>
              </div>
              <Progress value={progress.percent} className="h-2.5" />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isMovie ? (
                <Button
                  type="button"
                  onClick={() => {
                    const nextWatched = progress.percent < 100;
                    void markMovieWatched(title.id, nextWatched);
                    toast.success(
                      nextWatched
                        ? `Marked “${title.name}” watched`
                        : `Marked “${title.name}” unwatched`,
                    );
                  }}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  {progress.percent >= 100 ? "Watched" : "Mark watched"}
                </Button>
              ) : progress.nextEpisode ? (
                <Button
                  type="button"
                  onClick={() => {
                    const ep = progress.nextEpisode!;
                    void toggleEpisodeWatched(title.id, ep.id);
                    toast.success(
                      `Marked S${ep.season_number}E${ep.episode_number} watched`,
                    );
                  }}
                >
                  <Check size={16} aria-hidden="true" />
                  Log S{progress.nextEpisode.season_number}E
                  {progress.nextEpisode.episode_number}
                </Button>
              ) : (
                <Badge variant="ahead" className="h-11 px-4 text-sm">
                  Series complete
                </Badge>
              )}

              <AddToListPopover titleId={title.id} titleName={title.name} />

              <Button
                type="button"
                variant="outline"
                onClick={() => setPlanOpen(true)}
              >
                <CalendarClock size={16} aria-hidden="true" />
                Set deadline
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={
                  tracking?.favorite
                    ? `Remove ${title.name} from favorites`
                    : `Add ${title.name} to favorites`
                }
                aria-pressed={tracking?.favorite ?? false}
                onClick={() => void toggleFavorite(title.id)}
              >
                <Heart
                  size={17}
                  className={
                    tracking?.favorite ? "fill-accent text-accent" : ""
                  }
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </div>

        {/* Poster on solid --accent panel */}
        <div className="flex items-center justify-center rounded-[24px] bg-accent p-8 sm:p-10">
          <div
            className={cn(
              posterClassName(title.art),
              "aspect-[2/3] w-full max-w-[300px] rounded-[16px]",
            )}
            role="img"
            aria-label={`Poster artwork for ${title.name}`}
          >
            {title.art.eyebrow ? (
              <span className="poster-caption-soft absolute left-4 top-4 text-xs font-medium">
                {title.art.eyebrow}
              </span>
            ) : null}
            <div className="poster-gradient-scrim absolute inset-x-0 bottom-0 p-5 pt-16">
              <p className="font-display text-3xl leading-tight">{title.name}</p>
              <p className="poster-caption-soft mt-1 text-sm">{title.year}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Three large stats separated by hairlines */}
      <section
        className="mt-12 grid grid-cols-1 divide-y divide-line rounded-[24px] border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        aria-label="Title statistics"
      >
        <div className="p-6 text-center sm:p-8">
          <p className="font-display text-4xl tabular-nums text-text sm:text-5xl">
            {progress.percent}%
          </p>
          <p className="mt-1.5 type-small text-muted">Coverage completed</p>
        </div>
        <div className="p-6 text-center sm:p-8">
          <p className="font-display text-4xl tabular-nums text-text sm:text-5xl">
            {formatRuntime(progress.remainingMinutes)}
          </p>
          <p className="mt-1.5 type-small text-muted">Time remaining</p>
        </div>
        <div className="p-6 text-center sm:p-8">
          <p className="font-display text-4xl tabular-nums text-text sm:text-5xl">
            {isMovie ? 1 : progress.total}
          </p>
          <p className="mt-1.5 type-small text-muted">
            {isMovie ? "Feature runtime" : "Total episodes"}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <section className="mt-12">
        <Tabs defaultValue={isMovie ? "overview" : "episodes"}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="episodes">
              {isMovie ? "Playback" : "Episodes"}
            </TabsTrigger>
            <TabsTrigger value="cast">Cast</TabsTrigger>
            <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="space-y-8">
            <div className="grid gap-8 md:grid-cols-[1.5fr_1fr]">
              <div>
                <h2 className="font-display text-2xl text-text">Synopsis</h2>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
                  {title.overview}
                </p>

                <h3 className="mt-8 font-display text-xl text-text">
                  In your lists
                </h3>
                {listsContaining.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">
                    Not saved in any watchlist yet.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {listsContaining.map((list) => (
                      <Link
                        key={list.id}
                        href={`/lists/${list.id}`}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-text transition-colors hover:border-text"
                      >
                        <span aria-hidden="true">{list.emoji}</span>
                        <span>{list.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <dl className="divide-y divide-line rounded-[18px] border border-line bg-surface px-5">
                {[
                  { label: "Release date", value: formatFullDate(title.release_date) },
                  { label: "Language", value: title.language },
                  { label: "Country", value: title.country },
                  { label: "Status", value: title.status },
                  {
                    label: "Total runtime",
                    value: formatRuntime(progress.totalMinutes),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-3.5 text-sm"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="font-medium text-text text-right">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </TabsContent>

          {/* Episodes / Movie watch control */}
          <TabsContent value="episodes">
            {isMovie ? (
              <div className="flex flex-col items-start justify-between gap-4 rounded-[24px] border border-line bg-surface p-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-2xl text-text">
                    {progress.percent >= 100
                      ? "You’ve watched this film"
                      : "Ready to watch"}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Full runtime: {formatRuntime(title.runtime)}. Logging it
                    updates your monthly chart and streaks.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    const nextWatched = progress.percent < 100;
                    void markMovieWatched(title.id, nextWatched);
                    toast.success(
                      nextWatched ? "Marked as watched" : "Marked as unwatched",
                    );
                  }}
                >
                  {progress.percent >= 100 ? "Mark unwatched" : "Mark watched"}
                </Button>
              </div>
            ) : currentSeason ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Seasons"
                    className="inline-flex flex-wrap items-center gap-2"
                  >
                    {seasons.map((season) => {
                      const active =
                        season.season_number === currentSeason.season_number;
                      const doneCount = season.episodes.filter((ep) =>
                        watchedSet.has(ep.id),
                      ).length;
                      return (
                        <button
                          key={season.season_number}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedSeason(season.season_number)}
                          className={cn(
                            "min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors",
                            active
                              ? "border-transparent bg-solid text-on-solid"
                              : "border-line bg-surface text-text hover:border-muted",
                          )}
                        >
                          {season.name}{" "}
                          <span className="opacity-75 tabular-nums">
                            ({doneCount}/{season.episodes.length})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void markSeasonWatched(
                        title.id,
                        currentSeason.season_number,
                        !seasonAllWatched,
                      );
                      toast.success(
                        !seasonAllWatched
                          ? `Marked ${currentSeason.name} watched`
                          : `Cleared ${currentSeason.name}`,
                      );
                    }}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    {seasonAllWatched
                      ? `Unmark ${currentSeason.name}`
                      : "Mark season watched"}
                  </Button>
                </div>

                <ul className="divide-y divide-line overflow-hidden rounded-[24px] border border-line bg-surface">
                  {currentSeason.episodes.map((ep) => {
                    const watched = watchedSet.has(ep.id);
                    const idStr = `ep-${ep.id}`;
                    return (
                      <li
                        key={ep.id}
                        className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-bg/50"
                      >
                        <div className="pt-1">
                          <Checkbox
                            id={idStr}
                            checked={watched}
                            onCheckedChange={() => {
                              void toggleEpisodeWatched(title.id, ep.id);
                            }}
                            aria-label={`Mark episode ${ep.episode_number} ${ep.name} as ${watched ? "unwatched" : "watched"}`}
                          />
                        </div>
                        <label
                          htmlFor={idStr}
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={cn(
                                "text-base font-semibold",
                                watched
                                  ? "text-muted line-through"
                                  : "text-text",
                              )}
                            >
                              <span className="tabular-nums text-muted no-underline mr-2">
                                {String(ep.episode_number).padStart(2, "0")}
                              </span>
                              {ep.name}
                            </p>
                            <span className="type-small tabular-nums text-muted">
                              {ep.runtime}m · {formatFullDate(ep.air_date)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-muted">
                            {ep.overview}
                          </p>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <EmptyState
                title="No episodes listed"
                description="Episode metadata has not been added for this series yet."
              />
            )}
          </TabsContent>

          {/* Cast */}
          <TabsContent value="cast">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {title.cast.map((member) => {
                const initials = member.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2);
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-4 rounded-[18px] border border-line bg-surface p-4"
                  >
                    <div
                      aria-hidden="true"
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tint font-display text-lg text-text"
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">
                        {member.name}
                      </p>
                      <p className="truncate type-small text-muted">
                        as {member.character}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* Notes with spoiler blur */}
          <TabsContent value="notes" className="space-y-6">
            <form
              onSubmit={(event) => void handleAddNote(event)}
              className="rounded-[24px] border border-line bg-surface p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl text-text">Add a note</h2>
                <div className="flex items-center gap-2.5">
                  <Label htmlFor="note-spoiler" className="text-sm text-muted">
                    Contains spoilers
                  </Label>
                  <Switch
                    id="note-spoiler"
                    checked={noteSpoiler}
                    onCheckedChange={setNoteSpoiler}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                <Textarea
                  value={noteBody}
                  onChange={(event) => setNoteBody(event.target.value)}
                  placeholder="Write down a scene, detail, or reflection..."
                  aria-label="Note text"
                  required
                />
                <div className="flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="note-ep">Episode tag (optional)</Label>
                    <Input
                      id="note-ep"
                      value={noteEpRef}
                      onChange={(event) => setNoteEpRef(event.target.value)}
                      placeholder={isMovie ? "e.g. Ending" : "e.g. S2E1"}
                    />
                  </div>
                  <Button type="submit" disabled={!noteBody.trim()}>
                    Save note
                  </Button>
                </div>
              </div>
            </form>

            {notes.length === 0 ? (
              <EmptyState
                title="No notes yet"
                description="Capture thoughts on cinematography, plot twists, or favorite lines above."
              />
            ) : (
              <div className="space-y-3">
                {notes.map((note) => {
                  const revealed = revealedNotes.has(note.id);
                  const hidden = note.spoiler && !revealed;
                  return (
                    <article
                      key={note.id}
                      className="rounded-[18px] border border-line bg-surface p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="type-small text-muted">
                            {formatFullDate(note.created_at)}
                          </span>
                          {note.episode_ref ? (
                            <Badge variant="outline">{note.episode_ref}</Badge>
                          ) : null}
                          {note.spoiler ? (
                            <Badge variant="behind">Spoiler</Badge>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          {note.spoiler ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => toggleReveal(note.id)}
                            >
                              {revealed ? (
                                <>
                                  <EyeOff size={14} aria-hidden="true" />
                                  Hide
                                </>
                              ) : (
                                <>
                                  <Eye size={14} aria-hidden="true" />
                                  Reveal spoiler
                                </>
                              )}
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Delete note"
                            onClick={() => {
                              void deleteNote(note.id);
                              toast.success("Note deleted");
                            }}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      <p
                        className={cn(
                          "mt-3 text-base leading-relaxed text-text",
                          hidden ? "spoiler-blurred" : "spoiler-revealed",
                        )}
                        aria-hidden={hidden}
                      >
                        {note.body}
                      </p>
                      {hidden ? (
                        <p className="mt-2 type-small text-muted">
                          Hidden to avoid spoilers. Select “Reveal spoiler” to
                          read.
                        </p>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </section>

      <PlanDialog
        open={planOpen}
        onOpenChange={setPlanOpen}
        defaultTargetType="title"
        defaultTargetId={title.id}
        defaultLabel={`Finish ${title.name}`}
      />
    </div>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Heart,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { NoNotesIcon } from "@/components/empty-state-icons";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { AddToListPopover } from "@/features/discover/AddToListPopover";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { WatchProviders } from "@/components/signature/WatchProviders";
import { PlanDialog } from "@/features/planner/PlanDialog";
import { ListIcon } from "@/components/lists/ListIcon";
import { useLibrary } from "@/lib/library/LibraryContext";
import type { CastMember, Episode, Title } from "@/lib/library/types";
import {
  getTmdbBackdropUrl,
  getTmdbProfileUrl,
  getTmdbStillUrl,
} from "@/lib/tmdb/images";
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

function EpisodeStill({
  episode,
  watched,
}: {
  episode: Episode;
  watched: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const stillUrl = getTmdbStillUrl(episode.still_path, "w300");

  if (!stillUrl || imgFailed) return null;

  return (
    <div className="relative aspect-[16/9] w-28 shrink-0 overflow-hidden rounded-[12px] border border-line bg-bg sm:w-36">
      <img
        src={stillUrl}
        alt={`Still from episode ${episode.episode_number}: ${episode.name}`}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-200",
          watched && "opacity-60",
        )}
      />
    </div>
  );
}

function CastAvatar({ member }: { member: CastMember }) {
  const [imgFailed, setImgFailed] = useState(false);
  const profileUrl = getTmdbProfileUrl(member.profile_path, "w185");
  const initials = member.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  useEffect(() => {
    setImgFailed(false);
  }, [profileUrl]);

  if (profileUrl && !imgFailed) {
    return (
      <img
        src={profileUrl}
        alt={member.name}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="h-20 w-20 shrink-0 rounded-[12px] border border-line bg-bg object-cover object-top"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="grid h-20 w-20 shrink-0 place-items-center rounded-[12px] border border-line bg-tint font-display text-2xl text-text"
    >
      {initials}
    </div>
  );
}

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
    upsertTitle,
  } = useLibrary();

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [noteBody, setNoteBody] = useState("");
  const [noteEpRef, setNoteEpRef] = useState("");
  const [noteSpoiler, setNoteSpoiler] = useState(false);
  const [revealedNotes, setRevealedNotes] = useState<Set<string>>(new Set());
  const [planOpen, setPlanOpen] = useState(false);
  const [detailFetchFailed, setDetailFetchFailed] = useState(false);
  const [detailRetryCount, setDetailRetryCount] = useState(0);
  const fetchedDetailIdsRef = useRef<Set<string>>(new Set());
  const inFlightDetailIdsRef = useRef<Set<string>>(new Set());
  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const galleryScrollRef = useRef<HTMLDivElement | null>(null);
  const galleryDragRef = useRef({
    isDown: false,
    startX: 0,
    startScrollLeft: 0,
    dragged: false,
  });

  const title = useMemo(() => {
    if (!snapshot) return null;
    return snapshot.titles.find((t) => t.id === id) ?? null;
  }, [snapshot, id]);

  const isTmdbRouteId = /^tmdb-(movie|tv)-(\d+)$/.test(id);

  useEffect(() => {
    setDetailFetchFailed(false);
  }, [id]);

  useEffect(() => {
    if (loading || !snapshot) return;
    const match = id.match(/^tmdb-(movie|tv)-(\d+)$/);
    if (!match) return;

    const mediaType = match[1] as "movie" | "tv";
    const tmdbId = Number(match[2]);
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) return;

    const needsEpisodes =
      mediaType === "tv" &&
      (!title ||
        !title.seasons ||
        title.seasons.every((s) => s.episodes.length === 0) ||
        (title.total_seasons !== undefined &&
          title.seasons.length < Math.min(title.total_seasons, 20)));
    const needsCastProfiles =
      Boolean(title) &&
      title!.cast.length > 0 &&
      title!.cast.some((member) => member.profile_path === undefined);
    const needsGallery = Boolean(title) && title!.gallery_images === undefined;
    const needsProviders = Boolean(title) && title!.watch_providers === undefined;
    const needsDetails =
      !title ||
      title.cast.length === 0 ||
      needsCastProfiles ||
      needsGallery ||
      needsProviders;
    if (!needsEpisodes && !needsDetails) return;
    const inFlight = inFlightDetailIdsRef.current;
    if (fetchedDetailIdsRef.current.has(id) || inFlight.has(id)) {
      return;
    }

    let cancelled = false;
    inFlight.add(id);
    setDetailFetchFailed(false);
    fetch(`/api/tmdb/title/${mediaType}/${tmdbId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load title details");
        return res.json();
      })
      .then(async (data: { title?: Title } | null) => {
        if (cancelled) return;
        if (!data?.title) {
          setDetailFetchFailed(true);
          return;
        }
        fetchedDetailIdsRef.current.add(id);
        await upsertTitle(data.title);
      })
      .catch(() => {
        if (!cancelled && !title) {
          setDetailFetchFailed(true);
        }
      })
      .finally(() => {
        inFlight.delete(id);
      });

    return () => {
      cancelled = true;
      inFlight.delete(id);
    };
  }, [id, loading, snapshot, title, upsertTitle, detailRetryCount]);

  if (loading || (!title && isTmdbRouteId && !detailFetchFailed)) {
    return <SplashScreen />;
  }
  if (!title && isTmdbRouteId && detailFetchFailed) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message="Could not load this title from TMDB. Please try again."
          onRetry={() => {
            fetchedDetailIdsRef.current.delete(id);
            setDetailFetchFailed(false);
            setDetailRetryCount((c) => c + 1);
          }}
        />
      </div>
    );
  }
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
  const galleryImages = (title.gallery_images ?? [])
    .map((path) => ({
      thumb: getTmdbBackdropUrl(path, "w780"),
      full: getTmdbBackdropUrl(path, "w1280"),
    }))
    .filter((img): img is { thumb: string; full: string } => Boolean(img.thumb && img.full));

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
                <Badge key={genre} variant="accent">
                  {genre}
                </Badge>
              ))}
            </div>

            <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,4.75rem)] leading-[0.98] text-text">
              {title.name}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
              {title.overview}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Star
                  size={15}
                  className="fill-star text-star"
                  aria-hidden="true"
                />
                <span className="tabular-nums">{title.rating.toFixed(1)}</span>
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
                  {title.director_or_creator?.trim() || "N/A"}
                </strong>
              </span>
            </div>

            {title.watch_providers && title.watch_providers.length > 0 ? (
              <div className="mt-4">
                <WatchProviders
                  providers={title.watch_providers}
                  link={title.watch_providers_link}
                />
              </div>
            ) : null}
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
                className="cursor-pointer"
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
                    tracking?.favorite ? "fill-red-500 text-red-500" : ""
                  }
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </div>

        {/* Poster on blurred image panel */}
        <div className="relative flex items-center justify-center overflow-hidden rounded-[24px] bg-surface p-8 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 scale-110 blur-2xl"
          >
            <PosterArtwork
              title={title}
              size="w342"
              priority
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-bg/25 dark:bg-bg/45" />
          </div>
          <PosterArtwork
            title={title}
            size="w780"
            priority
            className="relative z-10 aspect-[2/3] w-full max-w-[300px] rounded-[16px] shadow-2xl"
            ariaLabel={`Poster artwork for ${title.name}`}
          >
            {title.art.eyebrow ? (
              <span className="poster-badge absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                {title.art.eyebrow}
              </span>
            ) : null}
            <div className="poster-gradient-scrim absolute inset-x-0 bottom-0 p-5 pt-16">
              <p className="font-display text-3xl leading-tight">{title.name}</p>
              <p className="poster-caption-soft mt-1 text-sm">{title.year}</p>
            </div>
          </PosterArtwork>
        </div>
      </section>

      {/* Image gallery */}
      {galleryImages.length > 0 ? (
        <section className="mt-12" aria-label="Image gallery">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <h2 className="font-display text-2xl text-text">Gallery</h2>
              <span className="type-small tabular-nums text-muted">
                {pluralize(galleryImages.length, "image")}
              </span>
            </div>
            {galleryImages.length > 1 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const el = galleryScrollRef.current;
                    if (!el) return;
                    const step = Math.max(300, Math.round(el.clientWidth * 0.75));
                    el.scrollBy({ left: -step, behavior: "smooth" });
                  }}
                  aria-label="Previous gallery images"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
                >
                  <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = galleryScrollRef.current;
                    if (!el) return;
                    const step = Math.max(300, Math.round(el.clientWidth * 0.75));
                    el.scrollBy({ left: step, behavior: "smooth" });
                  }}
                  aria-label="Next gallery images"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
                >
                  <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
          <div
            ref={galleryScrollRef}
            onMouseDown={(event) => {
              const el = galleryScrollRef.current;
              if (!el || event.button !== 0) return;
              galleryDragRef.current = {
                isDown: true,
                startX: event.pageX,
                startScrollLeft: el.scrollLeft,
                dragged: false,
              };
              setIsDraggingGallery(true);
            }}
            onMouseMove={(event) => {
              const el = galleryScrollRef.current;
              const drag = galleryDragRef.current;
              if (!el || !drag.isDown) return;
              const delta = event.pageX - drag.startX;
              if (Math.abs(delta) > 6) {
                drag.dragged = true;
              }
              if (drag.dragged) {
                event.preventDefault();
                el.scrollLeft = drag.startScrollLeft - delta;
              }
            }}
            onMouseUp={() => {
              galleryDragRef.current.isDown = false;
              setIsDraggingGallery(false);
            }}
            onMouseLeave={() => {
              galleryDragRef.current.isDown = false;
              setIsDraggingGallery(false);
            }}
            className={cn(
              "-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0",
              isDraggingGallery
                ? "cursor-grabbing"
                : "cursor-grab snap-x snap-mandatory",
            )}
          >
            {galleryImages.map((img, idx) => (
              <button
                key={img.full}
                type="button"
                onClick={() => {
                  if (galleryDragRef.current.dragged) {
                    galleryDragRef.current.dragged = false;
                    return;
                  }
                  setActiveImageIndex(idx);
                }}
                className="group relative aspect-video w-[85vw] max-w-[460px] shrink-0 snap-start overflow-hidden rounded-[18px] border border-line bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-[380px] lg:w-[440px]"
                aria-label={`View gallery image ${idx + 1} of ${galleryImages.length} for ${title.name}`}
              >
                <img
                  src={img.thumb}
                  alt={`${title.name} still ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="pointer-events-none h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>
            ))}
          </div>
        </section>
      ) : null}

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
            {isMovie ? formatRuntime(title.runtime) : progress.total}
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
                        <ListIcon
                          icon={list.emoji}
                          color={list.color}
                          className="h-5 w-6"
                        />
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
                          className="flex min-w-0 flex-1 cursor-pointer flex-col gap-3 sm:flex-row sm:items-start sm:gap-4"
                        >
                          <EpisodeStill episode={ep} watched={watched} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p
                                className={cn(
                                  "text-base font-semibold",
                                  watched
                                    ? "text-muted line-through"
                                    : "text-text",
                                )}
                              >
                                <span className="mr-2 tabular-nums text-muted no-underline">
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
                          </div>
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
              {title.cast.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-4 rounded-[18px] border border-line bg-surface p-3"
                >
                  <CastAvatar member={member} />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-text">
                      {member.name}
                    </p>
                    <p className="truncate text-sm text-muted">
                      as {member.character}
                    </p>
                  </div>
                </div>
              ))}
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
                icon={<NoNotesIcon className="text-text" />}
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

      <Dialog
        open={activeImageIndex !== null}
        onOpenChange={(open) => {
          if (!open) setActiveImageIndex(null);
        }}
      >
        <DialogContent
          className="max-w-5xl border-line bg-surface p-3 sm:p-4"
          onKeyDown={(event) => {
            if (activeImageIndex === null || galleryImages.length <= 1) return;
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              setActiveImageIndex(
                (activeImageIndex - 1 + galleryImages.length) %
                  galleryImages.length,
              );
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              setActiveImageIndex((activeImageIndex + 1) % galleryImages.length);
            }
          }}
        >
          <DialogTitle className="sr-only">
            {title.name} gallery image{" "}
            {activeImageIndex !== null ? activeImageIndex + 1 : ""}
          </DialogTitle>
          {activeImageIndex !== null && galleryImages[activeImageIndex] ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-[14px] bg-bg">
                <img
                  src={galleryImages[activeImageIndex]!.full}
                  alt={`${title.name} still ${activeImageIndex + 1}`}
                  className="max-h-[65dvh] w-full object-contain sm:max-h-[75dvh]"
                />
                {galleryImages.length > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() =>
                        setActiveImageIndex(
                          (activeImageIndex - 1 + galleryImages.length) %
                            galleryImages.length,
                        )
                      }
                      className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-bg/85 text-text backdrop-blur-sm transition-colors hover:bg-bg sm:left-3"
                    >
                      <ChevronLeft size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() =>
                        setActiveImageIndex(
                          (activeImageIndex + 1) % galleryImages.length,
                        )
                      }
                      className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-bg/85 text-text backdrop-blur-sm transition-colors hover:bg-bg sm:right-3"
                    >
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>
              <p className="text-center type-small tabular-nums text-muted">
                {activeImageIndex + 1} / {galleryImages.length}
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { useEffect, Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  BookmarkPlus,
  Copy,
  Download,
  ExternalLink,
  Eye,
  QrCode,
  Send,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { NoListToShareIcon } from "@/components/empty-state-icons";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { APP_NAME, APP_SLUG, SITE_URL } from "@/lib/brand";
import { LIST_COLOR_OPTIONS, resolvePosterColors } from "@/lib/library/art";
import { getTmdbPosterUrl } from "@/lib/tmdb/images";
import { ListIcon } from "@/components/lists/ListIcon";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getListCoverage,
  getListTitles,
  getTitleProgress,
  getTotalWatchedMinutes,
  getWatchStreakDays,
} from "@/lib/library/selectors";
import type { ListColorKey, MediaType, Title, Watchlist } from "@/lib/library/types";
import { cn, formatHours, formatRuntime, pluralize } from "@/lib/utils";

type CardFormat = "9:16" | "1:1" | "16:9";
type CardTemplate = "grid" | "ranking" | "milestone";
type CardTheme = "light" | "dark" | "accent";

interface SharedTitleStub {
  id: string;
  tmdb_id: number;
  type: MediaType;
  name: string;
  year: number;
  rating: number;
  poster_path: string | null;
}

interface SharedListPayload {
  v: 1;
  n: string;
  d: string;
  c: ListColorKey;
  e: string;
  t: SharedTitleStub[];
}

function encodeSharedPayload(payload: SharedListPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const VALID_LIST_COLORS = new Set<string>(LIST_COLOR_OPTIONS.map((opt) => opt.key));

function decodeSharedPayload(raw: string | null): SharedListPayload | null {
  if (!raw) return null;
  try {
    const padded = raw.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + "=".repeat(padLen));
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SharedListPayload>;
    if (parsed.v !== 1 || typeof parsed.n !== "string" || !Array.isArray(parsed.t)) {
      return null;
    }
    const color: ListColorKey =
      typeof parsed.c === "string" && VALID_LIST_COLORS.has(parsed.c)
        ? (parsed.c as ListColorKey)
        : "violet";
    return {
      v: 1,
      n: parsed.n,
      d: typeof parsed.d === "string" ? parsed.d : "",
      c: color,
      e: typeof parsed.e === "string" ? parsed.e : "action",
      t: parsed.t.filter(
        (item): item is SharedTitleStub =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.tmdb_id === "number" &&
          (item.type === "movie" || item.type === "tv") &&
          typeof item.name === "string",
      ),
    };
  } catch {
    return null;
  }
}

function stubToTitle(stub: SharedTitleStub): Title {
  return {
    id: stub.id,
    tmdb_id: stub.tmdb_id,
    type: stub.type,
    name: stub.name,
    tagline: stub.type === "movie" ? "Film on TMDB." : "Series on TMDB.",
    overview: "Open this title to load full details from TMDB.",
    release_date: stub.year ? `${stub.year}-01-01` : "",
    year: stub.year || new Date().getFullYear(),
    vote_average: stub.rating || 0,
    rating: stub.rating || 0,
    genres: [stub.type === "movie" ? "Film" : "Series"],
    runtime: stub.type === "movie" ? 110 : 48,
    language: "English",
    country: "International",
    status: stub.type === "movie" ? "Released" : "Returning Series",
    director_or_creator: "N/A",
    poster_path: stub.poster_path ?? null,
    backdrop_path: null,
    art: { palette: "noir", motif: "eclipse", eyebrow: stub.type === "movie" ? "Film" : "Series" },
    cast: [],
    seasons: stub.type === "tv" ? [] : undefined,
  };
}

const FORMAT_DIMENSIONS: Record<CardFormat, { w: number; h: number; label: string }> = {
  "9:16": { w: 720, h: 1280, label: "Story 9:16" },
  "1:1": { w: 960, h: 960, label: "Square 1:1" },
  "16:9": { w: 1280, h: 720, label: "Wide 16:9" },
};

function loadPosterImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function ShareInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { snapshot, loading, error, reload, saveSharedListCopy, upsertTitles } = useLibrary();

  const initialListId = params.get("list") ?? "";
  const isReceiveMode = params.get("mode") === "receive";
  const incomingPayload = useMemo(
    () => decodeSharedPayload(params.get("data")),
    [params],
  );

  const [selectedListId, setSelectedListId] = useState(initialListId);
  const [format, setFormat] = useState<CardFormat>("1:1");
  const [template, setTemplate] = useState<CardTemplate>("grid");
  const [cardTheme, setCardTheme] = useState<CardTheme>("dark");
  const [includeNotes, setIncludeNotes] = useState(false); // off by default
  const [showQr, setShowQr] = useState(false);
  const [previewReceive, setPreviewReceive] = useState(
    isReceiveMode || Boolean(incomingPayload),
  );

  useEffect(() => {
    if (initialListId) {
      setSelectedListId(initialListId);
    }
    setPreviewReceive(isReceiveMode || Boolean(incomingPayload));
  }, [initialListId, isReceiveMode, incomingPayload]);

  const selectedList = useMemo<Watchlist | null>(() => {
    if (!snapshot) return null;
    if (previewReceive && incomingPayload) {
      return {
        id: initialListId || "shared-incoming",
        name: incomingPayload.n,
        description: incomingPayload.d,
        color: incomingPayload.c,
        emoji: incomingPayload.e,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
    return (
      snapshot.watchlists.find((w) => w.id === selectedListId) ??
      snapshot.watchlists[0] ??
      null
    );
  }, [snapshot, selectedListId, previewReceive, incomingPayload, initialListId]);

  if (loading) return <SplashScreen />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load sharing studio."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  if (!selectedList) {
    return (
      <div className="container-reel py-14">
        <EmptyState
          icon={<NoListToShareIcon className="text-text" />}
          title="No list to share yet"
          description="Create a watchlist first, then return here to design and share a card."
          actionLabel="Go to Lists"
          actionHref="/lists"
        />
      </div>
    );
  }

  const titles =
    previewReceive && incomingPayload
      ? incomingPayload.t.map(
          (stub) => snapshot.titles.find((t) => t.id === stub.id) ?? stubToTitle(stub),
        )
      : getListTitles(snapshot, selectedList.id);
  const coverage =
    previewReceive && incomingPayload
      ? {
          titleCount: titles.length,
          watchedUnits: 0,
          totalUnits: titles.length,
          percent: 0,
          remainingMinutes: titles.reduce((sum, t) => sum + t.runtime, 0),
          completedTitles: 0,
        }
      : getListCoverage(snapshot, selectedList.id);
  const totalMinutes = getTotalWatchedMinutes(snapshot);
  const streak = getWatchStreakDays(snapshot);

  const shareNotes = includeNotes
    ? snapshot.notes
        .filter((n) => !n.spoiler && titles.some((t) => t.id === n.title_id))
        .slice(0, 2)
    : [];

  const encodedPayload = encodeSharedPayload({
    v: 1,
    n: selectedList.name,
    d: selectedList.description,
    c: selectedList.color,
    e: selectedList.emoji,
    t: titles.slice(0, 40).map((t) => ({
      id: t.id,
      tmdb_id: t.tmdb_id,
      type: t.type,
      name: t.name,
      year: t.year,
      rating: t.rating,
      poster_path: t.poster_path,
    })),
  });

  const sharePath = `/share?mode=receive&list=${encodeURIComponent(selectedList.id)}&data=${encodeURIComponent(encodedPayload)}`;
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${sharePath}`
      : `${SITE_URL}${sharePath}`;

  const shareText = `Check out my ${APP_NAME} list "${selectedList.name}" (${pluralize(titles.length, "title")}, ${coverage.percent}% watched)`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied");
    } catch {
      toast.error("Could not access clipboard. Copy manually from the address bar.");
    }
  };

  const handleDownloadPng = async () => {
    const dim = FORMAT_DIMENSIONS[format];
    const canvas = document.createElement("canvas");
    canvas.width = dim.w;
    canvas.height = dim.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const readVar = (name: string) => styles.getPropertyValue(name).trim();
    const bg =
      cardTheme === "accent"
        ? readVar("--accent")
        : cardTheme === "light"
          ? readVar("--share-light-bg")
          : readVar("--share-dark-bg");
    const fg =
      cardTheme === "accent"
        ? readVar("--on-accent")
        : cardTheme === "light"
          ? readVar("--share-light-fg")
          : readVar("--share-dark-fg");
    const sub =
      cardTheme === "accent"
        ? fg
        : cardTheme === "light"
          ? readVar("--share-light-muted")
          : readVar("--share-dark-muted");
    const posterInk = readVar("--poster-ink");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, dim.w, dim.h);

    const pad = Math.round(dim.w * 0.08);
    ctx.fillStyle = fg;
    ctx.font = `600 ${Math.round(dim.w * 0.032)}px system-ui, sans-serif`;
    ctx.fillText(APP_NAME, pad, pad + 24);

    ctx.font = `700 ${Math.round(dim.w * 0.072)}px Georgia, serif`;
    ctx.fillText(selectedList.name.slice(0, 26), pad, pad + 104);

    ctx.fillStyle = sub;
    ctx.font = `500 ${Math.round(dim.w * 0.03)}px system-ui, sans-serif`;
    ctx.fillText(
      `${pluralize(titles.length, "title")} · ${coverage.percent}% watched · ${formatRuntime(coverage.remainingMinutes)} left`,
      pad,
      pad + 150,
    );

    const contentTop = pad + 190;
    const notesReserve = shareNotes.length > 0 ? 116 : 0;
    const contentH = dim.h - contentTop - pad - notesReserve;

    if (template === "grid") {
      const cols = format === "16:9" ? 4 : 2;
      const rows = format === "16:9" ? 1 : 2;
      const gap = 18;
      const cardW = (dim.w - pad * 2 - gap * (cols - 1)) / cols;
      const cardH = Math.min(contentH / rows - gap, cardW * 1.38);
      const gridItems = titles.slice(0, cols * rows);
      const posterImgs = await Promise.all(
        gridItems.map((title) =>
          loadPosterImage(getTmdbPosterUrl(title.poster_path, "w342")),
        ),
      );

      gridItems.forEach((title, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const x = pad + c * (cardW + gap);
        const y = contentTop + r * (cardH + gap);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 16);
        ctx.clip();

        const img = posterImgs[idx];
        if (img) {
          drawCoverImage(ctx, img, x, y, cardW, cardH);
          const scrim = ctx.createLinearGradient(x, y + cardH * 0.45, x, y + cardH);
          scrim.addColorStop(0, "rgba(0,0,0,0)");
          scrim.addColorStop(1, "rgba(0,0,0,0.78)");
          ctx.fillStyle = scrim;
          ctx.fillRect(x, y, cardW, cardH);
        } else {
          const pal = resolvePosterColors(title.art);
          const grad = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
          grad.addColorStop(0, pal.a || bg);
          grad.addColorStop(0.6, pal.b || fg);
          grad.addColorStop(1, pal.c || sub);
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, cardW, cardH);
        }

        ctx.fillStyle = posterInk;
        ctx.font = `700 ${Math.round(cardW * 0.095)}px Georgia, serif`;
        ctx.fillText(title.name.slice(0, 18), x + 16, y + cardH - 22);
        ctx.restore();
      });
    } else if (template === "ranking") {
      titles.slice(0, 5).forEach((title, idx) => {
        const rowY = contentTop + idx * 68;
        ctx.fillStyle = sub;
        ctx.font = `700 28px Georgia, serif`;
        ctx.fillText(String(idx + 1).padStart(2, "0"), pad, rowY + 34);
        ctx.fillStyle = fg;
        ctx.font = `600 28px system-ui, sans-serif`;
        ctx.fillText(title.name, pad + 60, rowY + 34, dim.w - pad * 2 - 60);
      });
    } else {
      ctx.fillStyle = fg;
      ctx.font = `700 ${Math.round(dim.w * 0.22)}px Georgia, serif`;
      ctx.fillText(`${formatHours(totalMinutes)}h`, pad, contentTop + 200);
      ctx.fillStyle = sub;
      ctx.font = `500 ${Math.round(dim.w * 0.04)}px system-ui, sans-serif`;
      ctx.fillText(`watched · ${streak}-day streak active`, pad, contentTop + 260);
    }

    if (shareNotes.length > 0) {
      const notesTop = dim.h - pad - notesReserve + 16;
      ctx.strokeStyle = sub;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad, notesTop);
      ctx.lineTo(dim.w - pad, notesTop);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = sub;
      ctx.font = `500 ${Math.round(dim.w * 0.026)}px system-ui, sans-serif`;
      shareNotes.forEach((note, idx) => {
        const snippet =
          note.body.length > 72 ? `${note.body.slice(0, 72)}…` : note.body;
        ctx.fillText(`“${snippet}”`, pad, notesTop + 34 + idx * 36);
      });
    }

    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${APP_SLUG}-${selectedList.id}-${format.replace(":", "x")}.png`;
    link.click();
    toast.success("Downloaded share card image");
  };

  const handleSaveCopy = async () => {
    const missingTitles = titles.filter(
      (title) => !snapshot.titles.some((existing) => existing.id === title.id),
    );
    if (missingTitles.length > 0) {
      await upsertTitles(missingTitles);
    }
    const created = await saveSharedListCopy(
      selectedList.name,
      selectedList.description,
      selectedList.color,
      selectedList.emoji,
      titles.map((t) => t.id),
    );
    toast.success(`Saved “${created.name}” to your lists`);
    router.push(`/lists/${created.id}`);
  };

  const cardAspectClass =
    format === "9:16"
      ? "aspect-[9/16] max-w-[340px]"
      : format === "16:9"
        ? "aspect-[16/9] max-w-[600px]"
        : "aspect-square max-w-[440px]";

  const previewThemeClass =
    cardTheme === "light"
      ? "theme-light bg-bg text-text border-line"
      : cardTheme === "dark"
        ? "theme-dark bg-bg text-text border-line"
        : "bg-accent text-on-accent border-transparent";

  return (
    <div className="container-reel py-10 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="type-section text-text">
            {previewReceive ? "Shared list" : "Share your shelf"}
          </h1>
          <p className="mt-3 text-base text-muted">
            {previewReceive
              ? "Someone shared this curated watchlist with you. Save a copy to track it yourself."
              : "Pick a format, template, and theme to preview and export a clean card."}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setPreviewReceive((prev) => !prev)}
        >
          <Eye size={16} aria-hidden="true" />
          {previewReceive ? "Back to composer" : "Preview receiving view"}
        </Button>
      </header>

      {previewReceive ? (
        /* Receiving view */
        <section className="mt-10 rounded-[24px] border border-line bg-surface p-6 md:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <span
                  className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-bg shadow-sm"
                  aria-hidden="true"
                >
                  <ListIcon
                    icon={selectedList.emoji}
                    color={selectedList.color}
                    className="h-10 w-12"
                  />
                </span>
                <Badge variant="outline">Shared via {APP_NAME}</Badge>
              </div>
              <h2 className="mt-4 font-display text-4xl text-text">
                {selectedList.name}
              </h2>
              <p className="mt-2 max-w-xl text-base text-muted">
                {selectedList.description}
              </p>
              <p className="mt-3 type-small text-muted">
                {pluralize(titles.length, "title")} ·{" "}
                {formatRuntime(coverage.remainingMinutes)} total left
              </p>
            </div>

            <Button type="button" onClick={() => void handleSaveCopy()}>
              <BookmarkPlus size={16} aria-hidden="true" />
              Save a copy
            </Button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {titles.map((title) => {
              const prog = getTitleProgress(snapshot, title);
              return (
                <div
                  key={title.id}
                  className="rounded-[18px] border border-line bg-bg p-2"
                >
                  <PosterArtwork
                    title={title}
                    size="w342"
                    className="aspect-[2/3] w-full rounded-[12px]"
                  >
                    <div className="poster-gradient-scrim absolute inset-x-0 bottom-0 p-3 pt-10">
                      <p className="font-display text-lg leading-tight">
                        {title.name}
                      </p>
                      <p className="poster-caption-soft text-[12px]">
                        {title.year} · {prog.percent}%
                      </p>
                    </div>
                  </PosterArtwork>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* Composer + live preview */
        <section className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Controls */}
          <div className="space-y-6 rounded-[24px] border border-line bg-surface p-6">
            <div className="space-y-2">
              <Label htmlFor="share-list-select">Watchlist</Label>
              <Select
                value={selectedList.id}
                onValueChange={setSelectedListId}
              >
                <SelectTrigger id="share-list-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {snapshot.watchlists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-text">Format</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FORMAT_DIMENSIONS) as CardFormat[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={format === key}
                    onClick={() => setFormat(key)}
                    className={cn(
                      "min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors",
                      format === key
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-bg text-text hover:border-muted",
                    )}
                  >
                    {FORMAT_DIMENSIONS[key].label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-text">Template</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "grid", label: "Poster grid" },
                    { key: "ranking", label: "Ranking" },
                    { key: "milestone", label: "Milestone" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={template === item.key}
                    onClick={() => setTemplate(item.key)}
                    className={cn(
                      "min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors",
                      template === item.key
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-bg text-text hover:border-muted",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-text">Card theme</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "light", label: "Light" },
                    { key: "dark", label: "Dark" },
                    { key: "accent", label: "Accent" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={cardTheme === item.key}
                    onClick={() => setCardTheme(item.key)}
                    className={cn(
                      "min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors",
                      cardTheme === item.key
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-bg text-text hover:border-muted",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="flex items-center justify-between rounded-full border border-line bg-bg px-4 py-2.5">
              <Label htmlFor="include-notes" className="text-sm font-medium text-text">
                Include my notes
              </Label>
              <Switch
                id="include-notes"
                checked={includeNotes}
                onCheckedChange={setIncludeNotes}
              />
            </div>

            {/* Primary actions */}
            <div className="flex flex-wrap gap-2.5 border-t border-line pt-5">
              <Button type="button" onClick={() => void handleCopyLink()}>
                <Copy size={16} aria-hidden="true" />
                Copy link
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleDownloadPng()}
              >
                <Download size={16} aria-hidden="true" />
                Download image
              </Button>
              <Button
                type="button"
                variant="outline"
                aria-expanded={showQr}
                onClick={() => setShowQr((prev) => !prev)}
              >
                <QrCode size={16} aria-hidden="true" />
                QR code
              </Button>
            </div>

            {titles.length > 40 ? (
              <p className="type-small text-muted">
                Note: share links include the first 40 titles to keep URLs compact.
              </p>
            ) : null}

            {showQr ? (
              <div className="flex flex-col items-center gap-3 rounded-[18px] border border-line bg-bg p-5">
                {shareUrl.length > 2200 ? (
                  <p className="text-center type-small text-muted">
                    This link is long because it embeds many titles. If your scanner
                    struggles with the QR code, use <strong>Copy link</strong> instead.
                  </p>
                ) : null}
                <div className="rounded-[12px] bg-[var(--qr-surface)] p-3">
                  <QRCodeSVG value={shareUrl} size={148} />
                </div>
                <p className="text-center type-small text-muted break-all">
                  {shareUrl}
                </p>
              </div>
            ) : null}

            {/* Social destinations */}
            <div className="space-y-2 border-t border-line pt-5">
              <p className="type-small font-medium text-muted">Share directly</p>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    label: "WhatsApp",
                    href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
                  },
                  {
                    label: "Facebook",
                    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
                  },
                  {
                    label: "X",
                    href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
                  },
                  {
                    label: "Telegram",
                    href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
                  },
                ].map((dest) => (
                  <a
                    key={dest.label}
                    href={dest.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-bg px-4 text-sm font-medium text-text transition-colors hover:border-text"
                  >
                    {dest.label === "Telegram" ? (
                      <Send size={14} aria-hidden="true" />
                    ) : (
                      <ExternalLink size={14} aria-hidden="true" />
                    )}
                    {dest.label}
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Live preview stage */}
          <div className="flex min-h-[520px] flex-col items-center justify-center rounded-[24px] border border-line bg-surface/60 p-5 sm:p-8 lg:sticky lg:top-[100px]">
            <div
              className={cn(
                previewThemeClass,
                cardAspectClass,
                "flex w-full flex-col justify-between overflow-hidden rounded-[24px] border transition-all duration-300",
                format === "16:9" ? "p-5" : "p-6",
              )}
              aria-label="Live share card preview"
            >
              <div className="shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 type-small font-semibold">
                    <Share2 size={13} aria-hidden="true" />
                    {APP_NAME}
                  </span>
                  <span
                    className="grid h-9 w-10 place-items-center rounded-xl border border-line/70 bg-bg/90"
                    aria-hidden="true"
                  >
                    <ListIcon
                      icon={selectedList.emoji}
                      color={selectedList.color}
                      className="h-7 w-8"
                    />
                  </span>
                </div>

                <h2
                  className={cn(
                    "font-display leading-tight",
                    format === "16:9"
                      ? "mt-2 text-2xl sm:text-3xl"
                      : "mt-3 text-3xl sm:text-4xl",
                  )}
                >
                  {selectedList.name}
                </h2>
                <p
                  className={cn(
                    "mt-1 type-small",
                    cardTheme === "accent" ? "opacity-85" : "text-muted",
                  )}
                >
                  {pluralize(titles.length, "title")} · {coverage.percent}%
                  watched · {formatRuntime(coverage.remainingMinutes)} left
                </p>
              </div>

              <div className="my-4 flex min-h-0 flex-1 flex-col justify-center">
                {template === "grid" ? (
                  <div
                    className={cn(
                      "grid h-full min-h-0 w-full gap-2.5",
                      format === "16:9"
                        ? "grid-cols-4 grid-rows-1"
                        : "grid-cols-2 grid-rows-2",
                    )}
                  >
                    {titles.slice(0, 4).map((title) => (
                      <PosterArtwork
                        key={title.id}
                        title={title}
                        size="w342"
                        className="min-h-0 h-full w-full rounded-[12px]"
                      >
                        <div className="poster-gradient-scrim absolute inset-x-0 bottom-0 p-2 pt-8">
                          <p className="truncate font-display text-xs sm:text-sm">
                            {title.name}
                          </p>
                        </div>
                      </PosterArtwork>
                    ))}
                  </div>
                ) : template === "ranking" ? (
                  <ol
                    className={cn(
                      "flex min-h-0 flex-col justify-center",
                      format === "16:9" ? "gap-1.5" : "gap-2",
                    )}
                  >
                    {titles.slice(0, format === "16:9" ? 3 : 5).map((title, idx) => (
                      <li
                        key={title.id}
                        className={cn(
                          "flex items-center gap-3 rounded-[12px] border px-3",
                          format === "16:9" ? "py-1.5" : "py-2",
                          cardTheme === "accent"
                            ? "border-current/25"
                            : "border-line bg-surface",
                        )}
                      >
                        <span className="w-6 shrink-0 font-display text-base tabular-nums sm:text-lg">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <PosterArtwork
                          title={title}
                          size="w185"
                          className={
                            format === "16:9"
                              ? "h-7 w-5 shrink-0 rounded-[4px]"
                              : "h-9 w-7 shrink-0 rounded-[6px]"
                          }
                        />
                        <span className="min-w-0 truncate text-sm font-semibold">
                          {title.name}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="flex flex-col justify-center py-2">
                    <p
                      className={cn(
                        "font-display leading-none tabular-nums",
                        format === "16:9"
                          ? "text-5xl sm:text-6xl"
                          : "text-6xl sm:text-7xl",
                      )}
                    >
                      {formatHours(totalMinutes)}h
                    </p>
                    <p
                      className={cn(
                        "mt-2 text-sm font-medium sm:text-base",
                        cardTheme === "accent" ? "opacity-90" : "text-muted",
                      )}
                    >
                      logged across {snapshot.watchlists.length} lists ·{" "}
                      {streak}-day streak alive
                    </p>
                  </div>
                )}
              </div>

              <div className="shrink-0">
                {shareNotes.length > 0 ? (
                  <div
                    className={cn(
                      "space-y-1 border-t pt-2.5",
                      cardTheme === "accent" ? "border-current/25" : "border-line",
                    )}
                  >
                    {shareNotes.map((note) => (
                      <p key={note.id} className="line-clamp-2 text-[12px] opacity-90">
                        “{note.body}”
                      </p>
                    ))}
                  </div>
                ) : (
                  <p
                    className={cn(
                      "type-small",
                      cardTheme === "accent" ? "opacity-80" : "text-muted",
                    )}
                  >
                    {includeNotes
                      ? "No non-spoiler notes attached to this list."
                      : "Notes excluded"}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export function ShareView() {
  return (
    <Suspense fallback={<SplashScreen />}>
      <ShareInner />
    </Suspense>
  );
}

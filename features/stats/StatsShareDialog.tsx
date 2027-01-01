"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Send,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { APP_NAME, APP_SLUG } from "@/lib/brand";
import {
  getMilestoneSummary,
  getMilestoneSvgPaths,
} from "@/lib/library/milestones";
import type { MilestoneProgress } from "@/lib/library/types";
import { cn, formatHours } from "@/lib/utils";

type CardFormat = "1:1" | "9:16" | "16:9";
type CardTheme = "dark" | "light" | "accent";
type CardTemplate = "recap" | "trophies";

export interface ShareableStats {
  totalMinutes: number;
  completedMovies: number;
  watchedEpisodes: number;
  streak: number;
  genres: Array<{ genre: string; hours: number; percent: number }>;
  milestones: MilestoneProgress[];
}

const FORMAT_META: Record<
  CardFormat,
  { w: number; h: number; label: string; aspect: string; maxW: string }
> = {
  "1:1": {
    w: 1080,
    h: 1080,
    label: "Square 1:1",
    aspect: "aspect-square",
    maxW: "max-w-[380px]",
  },
  "9:16": {
    w: 1080,
    h: 1920,
    label: "Story 9:16",
    aspect: "aspect-[9/16]",
    maxW: "max-w-[260px]",
  },
  "16:9": {
    w: 1280,
    h: 720,
    label: "Wide 16:9",
    aspect: "aspect-[16/9]",
    maxW: "max-w-[460px]",
  },
};

const THEME_META: Record<
  CardTheme,
  {
    label: string;
    bg: string;
    surface: string;
    fg: string;
    muted: string;
    line: string;
    accent: string;
    previewClass: string;
  }
> = {
  dark: {
    label: "Dark",
    bg: "#0C0C0E",
    surface: "#17171A",
    fg: "#F5F4F6",
    muted: "#A2A1A9",
    line: "#2C2C31",
    accent: "#A97CF2",
    previewClass: "theme-dark bg-[#0C0C0E] text-[#F5F4F6] border-[#2C2C31]",
  },
  light: {
    label: "Light",
    bg: "#FFFFFF",
    surface: "#F3F3F5",
    fg: "#0A0A0A",
    muted: "#66666C",
    line: "#E2E2E5",
    accent: "#7F45D8",
    previewClass: "theme-light bg-[#FFFFFF] text-[#0A0A0A] border-[#E2E2E5]",
  },
  accent: {
    label: "Accent",
    bg: "#7F45D8",
    surface: "rgba(255,255,255,0.14)",
    fg: "#FFFFFF",
    muted: "rgba(255,255,255,0.82)",
    line: "rgba(255,255,255,0.22)",
    accent: "#FFFFFF",
    previewClass: "bg-[#7F45D8] text-white border-transparent",
  },
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function getFeaturedMilestones(
  milestones: MilestoneProgress[],
  count: number,
): MilestoneProgress[] {
  const rank = (m: MilestoneProgress) => {
    const kindBonus = m.kind === "trophy" ? 1 : 0;
    return m.earnedLevel * 10 + kindBonus;
  };
  return [...milestones]
    .sort((a, b) => rank(b) - rank(a) || b.progressToNext - a.progressToNext)
    .slice(0, count);
}

async function renderStatsCanvas(
  stats: ShareableStats,
  options: {
    format: CardFormat;
    theme: CardTheme;
    template: CardTemplate;
    displayName: string;
    includeGenres: boolean;
  },
): Promise<HTMLCanvasElement> {
  const dim = FORMAT_META[options.format];
  const palette = THEME_META[options.theme];
  const summary = getMilestoneSummary(stats.milestones);
  const hours = formatHours(stats.totalMinutes);

  const canvas = document.createElement("canvas");
  canvas.width = dim.w;
  canvas.height = dim.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const isWide = options.format === "16:9";
  const isStory = options.format === "9:16";
  const pad = Math.round(dim.w * (isWide ? 0.055 : 0.08));
  const svgTheme = options.theme === "light" ? "light" : "dark";

  // Background + subtle ambient glow
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, dim.w, dim.h);

  const glow = ctx.createRadialGradient(
    dim.w * 0.85,
    dim.h * 0.12,
    0,
    dim.w * 0.85,
    dim.h * 0.12,
    dim.w * 0.65,
  );
  glow.addColorStop(
    0,
    options.theme === "accent"
      ? "rgba(255,255,255,0.16)"
      : options.theme === "dark"
        ? "rgba(169,124,242,0.18)"
        : "rgba(127,69,216,0.10)",
  );
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, dim.w, dim.h);

  // Header brand line
  const headerY = pad + 26;
  ctx.fillStyle = palette.fg;
  ctx.font = `700 ${isWide ? 24 : 28}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(APP_NAME.toUpperCase(), pad, headerY);

  const yearTag = String(new Date().getFullYear());
  ctx.fillStyle = palette.muted;
  ctx.textAlign = "right";
  ctx.font = `600 ${isWide ? 22 : 24}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    options.displayName.trim()
      ? `${options.displayName.trim()} · ${yearTag}`
      : `STATS RECAP · ${yearTag}`,
    dim.w - pad,
    headerY,
  );
  ctx.textAlign = "left";

  // Divider
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, headerY + 26);
  ctx.lineTo(dim.w - pad, headerY + 26);
  ctx.stroke();

  const innerW = dim.w - pad * 2;
  const bodyTop = headerY + (isWide ? 68 : 88);

  if (options.template === "recap") {
    if (isWide) {
      // Two-column layout for 16:9
      const leftW = Math.round(innerW * 0.52);
      const rightX = pad + leftW + 44;
      const rightW = dim.w - pad - rightX;

      ctx.fillStyle = palette.muted;
      ctx.font = `600 20px system-ui, sans-serif`;
      ctx.fillText("TOTAL TIME WATCHED", pad, bodyTop + 12);

      ctx.fillStyle = palette.fg;
      ctx.font = `700 132px Georgia, serif`;
      ctx.fillText(`${hours}h`, pad, bodyTop + 132);

      // 4 mini KPI tiles
      const kpis = [
        { label: "Films", value: String(stats.completedMovies) },
        { label: "Episodes", value: String(stats.watchedEpisodes) },
        { label: "Streak", value: `${stats.streak}d` },
        { label: "Tiers", value: `${summary.unlockedTiers}/${summary.totalTiers}` },
      ];
      const gap = 16;
      const tileW = (leftW - gap) / 2;
      const tileH = 104;
      kpis.forEach((k, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const tx = pad + col * (tileW + gap);
        const ty = bodyTop + 178 + row * (tileH + gap);
        ctx.fillStyle = palette.surface;
        drawRoundedRect(ctx, tx, ty, tileW, tileH, 20);
        ctx.fill();
        ctx.strokeStyle = palette.line;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = palette.fg;
        ctx.font = `700 40px Georgia, serif`;
        ctx.fillText(k.value, tx + 22, ty + 52);
        ctx.fillStyle = palette.muted;
        ctx.font = `500 18px system-ui, sans-serif`;
        ctx.fillText(k.label, tx + 22, ty + 82);
      });

      // Right column: Top genres + featured medallions
      if (options.includeGenres && stats.genres.length > 0) {
        ctx.fillStyle = palette.muted;
        ctx.font = `600 18px system-ui, sans-serif`;
        ctx.fillText("TOP GENRES", rightX, bodyTop + 12);
        stats.genres.slice(0, 3).forEach((g, idx) => {
          const gy = bodyTop + 48 + idx * 62;
          ctx.fillStyle = palette.fg;
          ctx.font = `600 22px system-ui, sans-serif`;
          ctx.fillText(g.genre, rightX, gy);
          ctx.textAlign = "right";
          ctx.fillStyle = palette.muted;
          ctx.font = `500 20px system-ui, sans-serif`;
          ctx.fillText(`${g.hours}h`, rightX + rightW, gy);
          ctx.textAlign = "left";

          ctx.fillStyle = palette.line;
          drawRoundedRect(ctx, rightX, gy + 14, rightW, 10, 5);
          ctx.fill();
          ctx.fillStyle = palette.accent;
          drawRoundedRect(
            ctx,
            rightX,
            gy + 14,
            Math.max(12, Math.round((rightW * g.percent) / 100)),
            10,
            5,
          );
          ctx.fill();
        });
      }

      const featured = getFeaturedMilestones(stats.milestones, 4);
      const imgs = await Promise.all(
        featured.map((m) =>
          loadImage(getMilestoneSvgPaths(m.assetGroup, m.slug, m.earnedTier ?? "locked")[svgTheme]),
        ),
      );
      const shelfY = options.includeGenres ? bodyTop + 266 : bodyTop + 60;
      ctx.fillStyle = palette.muted;
      ctx.font = `600 18px system-ui, sans-serif`;
      ctx.fillText("TOP MILESTONES", rightX, shelfY);
      const iconSize = 84;
      const spacing = (rightW - iconSize * featured.length) / Math.max(1, featured.length - 1);
      featured.forEach((m, idx) => {
        const ix = rightX + idx * (iconSize + spacing);
        const iy = shelfY + 24;
        const img = imgs[idx];
        if (img) ctx.drawImage(img, ix, iy, iconSize, iconSize);
      });
    } else {
      // Square 1:1 or Story 9:16 vertical stack
      ctx.fillStyle = palette.muted;
      ctx.font = `600 ${isStory ? 24 : 22}px system-ui, sans-serif`;
      ctx.fillText("TOTAL TIME WATCHED", pad, bodyTop + 18);

      ctx.fillStyle = palette.fg;
      ctx.font = `700 ${isStory ? 184 : 148}px Georgia, serif`;
      ctx.fillText(`${hours}h`, pad, bodyTop + (isStory ? 196 : 158));

      const kpis = [
        { label: "Films finished", value: String(stats.completedMovies) },
        { label: "Episodes logged", value: String(stats.watchedEpisodes) },
        { label: "Active streak", value: `${stats.streak}d` },
        { label: "Tiers unlocked", value: `${summary.unlockedTiers}/${summary.totalTiers}` },
      ];
      const gap = 22;
      const tileW = (innerW - gap) / 2;
      const tileH = isStory ? 168 : 132;
      const kpiTop = bodyTop + (isStory ? 270 : 210);
      kpis.forEach((k, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const tx = pad + col * (tileW + gap);
        const ty = kpiTop + row * (tileH + gap);
        ctx.fillStyle = palette.surface;
        drawRoundedRect(ctx, tx, ty, tileW, tileH, 24);
        ctx.fill();
        ctx.strokeStyle = palette.line;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = palette.fg;
        ctx.font = `700 ${isStory ? 64 : 52}px Georgia, serif`;
        ctx.fillText(k.value, tx + 28, ty + (isStory ? 84 : 68));
        ctx.fillStyle = palette.muted;
        ctx.font = `500 ${isStory ? 24 : 21}px system-ui, sans-serif`;
        ctx.fillText(k.label, tx + 28, ty + (isStory ? 128 : 104));
      });

      let cursorY = kpiTop + tileH * 2 + gap + (isStory ? 90 : 54);

      if (options.includeGenres && stats.genres.length > 0) {
        ctx.fillStyle = palette.muted;
        ctx.font = `600 ${isStory ? 22 : 20}px system-ui, sans-serif`;
        ctx.fillText("TOP GENRES", pad, cursorY);
        cursorY += 44;

        stats.genres.slice(0, isStory ? 4 : 3).forEach((g) => {
          ctx.fillStyle = palette.fg;
          ctx.font = `600 ${isStory ? 28 : 24}px system-ui, sans-serif`;
          ctx.fillText(g.genre, pad, cursorY);
          ctx.textAlign = "right";
          ctx.fillStyle = palette.muted;
          ctx.font = `500 ${isStory ? 26 : 22}px system-ui, sans-serif`;
          ctx.fillText(`${g.hours}h`, dim.w - pad, cursorY);
          ctx.textAlign = "left";

          ctx.fillStyle = palette.line;
          drawRoundedRect(ctx, pad, cursorY + 16, innerW, isStory ? 14 : 12, 7);
          ctx.fill();
          ctx.fillStyle = palette.accent;
          drawRoundedRect(
            ctx,
            pad,
            cursorY + 16,
            Math.max(16, Math.round((innerW * g.percent) / 100)),
            isStory ? 14 : 12,
            7,
          );
          ctx.fill();
          cursorY += isStory ? 84 : 66;
        });
      }

      // Featured medallions row
      const featured = getFeaturedMilestones(stats.milestones, 4);
      const imgs = await Promise.all(
        featured.map((m) =>
          loadImage(getMilestoneSvgPaths(m.assetGroup, m.slug, m.earnedTier ?? "locked")[svgTheme]),
        ),
      );
      const iconSize = isStory ? 148 : 112;
      const medallionY = dim.h - pad - iconSize - 68;
      if (medallionY > cursorY + 20) {
        ctx.fillStyle = palette.muted;
        ctx.font = `600 ${isStory ? 22 : 18}px system-ui, sans-serif`;
        ctx.fillText("FEATURED MILESTONES", pad, medallionY - 22);
        const gapX = (innerW - iconSize * featured.length) / Math.max(1, featured.length - 1);
        featured.forEach((m, idx) => {
          const ix = pad + idx * (iconSize + gapX);
          const img = imgs[idx];
          if (img) ctx.drawImage(img, ix, medallionY, iconSize, iconSize);
        });
      }
    }
  } else {
    // Trophy Showcase template
    ctx.fillStyle = palette.muted;
    ctx.font = `600 ${isWide ? 20 : 22}px system-ui, sans-serif`;
    ctx.fillText("MILESTONES & TROPHIES", pad, bodyTop + 14);

    ctx.fillStyle = palette.fg;
    ctx.font = `700 ${isWide ? 84 : isStory ? 128 : 104}px Georgia, serif`;
    ctx.fillText(
      `${summary.unlockedTiers} / ${summary.totalTiers}`,
      pad,
      bodyTop + (isWide ? 96 : isStory ? 140 : 116),
    );

    ctx.fillStyle = palette.muted;
    ctx.font = `500 ${isWide ? 24 : 26}px system-ui, sans-serif`;
    ctx.fillText(
      `tiers unlocked · ${summary.percent}% complete`,
      pad,
      bodyTop + (isWide ? 136 : isStory ? 190 : 162),
    );

    // Tier pills row
    const pills = [
      { label: `Bronze: ${summary.bronzeCount}`, color: options.theme === "light" ? "#A65F2B" : "#D89562" },
      { label: `Silver: ${summary.silverCount}`, color: options.theme === "light" ? "#525F6C" : "#BFC8D2" },
      { label: `Gold: ${summary.goldCount}`, color: options.theme === "light" ? "#8D6400" : "#EBC153" },
    ];
    let px = pad;
    const py = bodyTop + (isWide ? 168 : isStory ? 236 : 204);
    ctx.font = `600 ${isWide ? 20 : 22}px system-ui, sans-serif`;
    pills.forEach((p) => {
      const textW = ctx.measureText(p.label).width;
      const pw = textW + 56;
      ctx.fillStyle = palette.surface;
      drawRoundedRect(ctx, px, py, pw, 48, 24);
      ctx.fill();
      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = options.theme === "accent" ? "#FFFFFF" : p.color;
      ctx.beginPath();
      ctx.arc(px + 22, py + 24, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.fg;
      ctx.fillText(p.label, px + 38, py + 31);
      px += pw + 14;
    });

    const gridCols = isWide ? 6 : 3;
    const gridRows = isWide ? 1 : isStory ? 3 : 2;
    const count = gridCols * gridRows;
    const featured = getFeaturedMilestones(stats.milestones, count);
    const imgs = await Promise.all(
      featured.map((m) =>
        loadImage(getMilestoneSvgPaths(m.assetGroup, m.slug, m.earnedTier ?? "locked")[svgTheme]),
      ),
    );

    const gridTop = py + (isWide ? 82 : isStory ? 110 : 88);
    const gap = isWide ? 20 : 24;
    const cardW = (innerW - gap * (gridCols - 1)) / gridCols;
    const cardH = isWide ? 260 : isStory ? 320 : 248;

    featured.forEach((m, idx) => {
      const col = idx % gridCols;
      const row = Math.floor(idx / gridCols);
      const cx = pad + col * (cardW + gap);
      const cy = gridTop + row * (cardH + gap);
      ctx.fillStyle = palette.surface;
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 24);
      ctx.fill();
      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const imgSize = isWide ? 116 : isStory ? 156 : 124;
      const img = imgs[idx];
      if (img) {
        ctx.drawImage(img, cx + (cardW - imgSize) / 2, cy + 28, imgSize, imgSize);
      }

      ctx.fillStyle = palette.fg;
      ctx.textAlign = "center";
      ctx.font = `700 ${isWide ? 18 : 22}px Georgia, serif`;
      const label = m.earnedTier ? m.tiers[m.earnedLevel - 1]!.label : m.name;
      ctx.fillText(label.slice(0, 16), cx + cardW / 2, cy + cardH - 52);

      ctx.fillStyle = palette.muted;
      ctx.font = `500 ${isWide ? 15 : 18}px system-ui, sans-serif`;
      ctx.fillText(
        m.earnedTier ? m.earnedTier.toUpperCase() : "IN PROGRESS",
        cx + cardW / 2,
        cy + cardH - 24,
      );
      ctx.textAlign = "left";
    });
  }

  // Footer watermark
  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${isWide ? 18 : 20}px system-ui, sans-serif`;
  ctx.fillText(`Tracked with ${APP_NAME}`, pad, dim.h - pad + 8);
  ctx.textAlign = "right";
  ctx.fillText(`${formatHours(stats.totalMinutes)}h · ${stats.streak}d streak`, dim.w - pad, dim.h - pad + 8);
  ctx.textAlign = "left";

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

export function StatsShareDialog({
  open,
  onOpenChange,
  stats,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stats: ShareableStats;
}) {
  const [format, setFormat] = useState<CardFormat>("1:1");
  const [theme, setTheme] = useState<CardTheme>("dark");
  const [template, setTemplate] = useState<CardTemplate>("recap");
  const [displayName, setDisplayName] = useState("");
  const [includeGenres, setIncludeGenres] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const summary = useMemo(
    () => getMilestoneSummary(stats.milestones),
    [stats.milestones],
  );
  const featuredPreview = useMemo(
    () => getFeaturedMilestones(stats.milestones, template === "trophies" ? 6 : 4),
    [stats.milestones, template],
  );

  const hours = formatHours(stats.totalMinutes);
  const shareText = useMemo(() => {
    const topGenre = stats.genres[0]?.genre;
    const prefix = displayName.trim()
      ? `${displayName.trim()}'s ${APP_NAME} stats`
      : `My ${APP_NAME} watching recap`;
    const parts = [
      `${hours}h watched`,
      `${stats.completedMovies} films finished`,
      `${stats.watchedEpisodes} episodes logged`,
      `${stats.streak}d streak`,
      `${summary.unlockedTiers}/${summary.totalTiers} milestone tiers unlocked`,
    ];
    if (topGenre) parts.push(`Top genre: ${topGenre}`);
    return `${prefix}\n${parts.join(" · ")}`;
  }, [displayName, hours, stats, summary]);

  const handleDownloadPng = async () => {
    setBusy(true);
    try {
      const canvas = await renderStatsCanvas(stats, {
        format,
        theme,
        template,
        displayName,
        includeGenres,
      });
      const blob = await canvasToBlob(canvas);
      if (!blob) throw new Error("Export failed");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${APP_SLUG}-stats-${template}-${format.replace(":", "x")}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Downloaded progress card PNG");
    } catch {
      toast.error("Could not generate share image.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyImage = async () => {
    setBusy(true);
    try {
      const canvas = await renderStatsCanvas(stats, {
        format,
        theme,
        template,
        displayName,
        includeGenres,
      });
      const blob = await canvasToBlob(canvas);
      if (!blob) throw new Error("Export failed");
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Copied image to clipboard");
      } else {
        toast.error("Image copy is not supported in this browser. Download PNG instead.");
      }
    } catch {
      toast.error("Could not copy image. Try downloading PNG instead.");
    } finally {
      setBusy(false);
    }
  };

  const handleNativeShare = async () => {
    setBusy(true);
    try {
      const canvas = await renderStatsCanvas(stats, {
        format,
        theme,
        template,
        displayName,
        includeGenres,
      });
      const blob = await canvasToBlob(canvas);
      if (!blob) throw new Error("Export failed");
      const file = new File([blob], `${APP_SLUG}-stats.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${APP_NAME} Stats`,
          text: shareText,
          files: [file],
        });
      } else if (navigator.share) {
        await navigator.share({ title: `${APP_NAME} Stats`, text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        toast.success("Native share unavailable — copied text recap instead");
      }
    } catch (err) {
      if ((err as DOMException)?.name !== "AbortError") {
        toast.error("Could not open share sheet.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      toast.success("Copied stats summary");
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      toast.error("Could not access clipboard.");
    }
  };

  const meta = FORMAT_META[format];
  const palette = THEME_META[theme];
  const svgTheme = theme === "light" ? "light" : "dark";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-4xl overflow-y-auto rounded-[24px] border-line bg-bg p-4 sm:p-6 lg:p-8">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal text-text">
            Share your progress
          </DialogTitle>
          <DialogDescription className="text-sm text-muted">
            Customize a clean recap card and export it as a high-resolution PNG, copy it, or share directly.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
          {/* Controls */}
          <div className="space-y-5 rounded-[20px] border border-line bg-surface p-4 sm:p-5">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-text">Template</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "recap", label: "Progress recap" },
                    { key: "trophies", label: "Trophy showcase" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={template === item.key}
                    onClick={() => setTemplate(item.key)}
                    className={cn(
                      "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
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
              <legend className="text-sm font-medium text-text">Format</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FORMAT_META) as CardFormat[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={format === key}
                    onClick={() => setFormat(key)}
                    className={cn(
                      "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                      format === key
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-bg text-text hover:border-muted",
                    )}
                  >
                    {FORMAT_META[key].label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-text">Theme</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(THEME_META) as CardTheme[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={theme === key}
                    onClick={() => setTheme(key)}
                    className={cn(
                      "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                      theme === key
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-bg text-text hover:border-muted",
                    )}
                  >
                    {THEME_META[key].label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-2">
              <Label htmlFor="stats-share-name">Display name (optional)</Label>
              <Input
                id="stats-share-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex or @alex"
                maxLength={28}
                className="bg-bg"
              />
            </div>

            {template === "recap" ? (
              <div className="flex items-center justify-between rounded-full border border-line bg-bg px-4 py-2">
                <Label htmlFor="stats-share-genres" className="text-xs font-medium text-text">
                  Include top genres
                </Label>
                <Switch
                  id="stats-share-genres"
                  checked={includeGenres}
                  onCheckedChange={setIncludeGenres}
                />
              </div>
            ) : null}

            {/* Actions */}
            <div className="space-y-2.5 border-t border-line pt-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDownloadPng()}
                  className="flex-1"
                >
                  <Download size={15} aria-hidden="true" />
                  Download PNG
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void handleCopyImage()}
                >
                  <ImageIcon size={15} aria-hidden="true" />
                  Copy image
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void handleNativeShare()}
                  className="flex-1"
                >
                  <Share2 size={15} aria-hidden="true" />
                  Share
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleCopyText()}
                >
                  {copiedText ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Copy size={15} aria-hidden="true" />
                  )}
                  {copiedText ? "Copied" : "Copy text"}
                </Button>
              </div>
            </div>

            {/* Social quick links */}
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              {[
                {
                  label: "X",
                  href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
                },
                {
                  label: "WhatsApp",
                  href: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
                },
                {
                  label: "Telegram",
                  href: `https://t.me/share/url?text=${encodeURIComponent(shareText)}`,
                },
              ].map((dest) => (
                <a
                  key={dest.label}
                  href={dest.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-3 py-1.5 text-xs font-semibold text-text transition-colors hover:border-text"
                >
                  {dest.label === "Telegram" ? (
                    <Send size={12} aria-hidden="true" />
                  ) : (
                    <ExternalLink size={12} aria-hidden="true" />
                  )}
                  {dest.label}
                </a>
              ))}
            </div>
          </div>

          {/* Live preview stage */}
          <div className="flex min-h-[260px] items-center justify-center rounded-[20px] border border-line bg-surface/60 p-4 sm:min-h-[380px] sm:p-6">
            <div
              className={cn(
                palette.previewClass,
                meta.aspect,
                meta.maxW,
                "flex w-full flex-col justify-between overflow-hidden rounded-[22px] border p-5 transition-all duration-300",
              )}
              aria-label="Live progress share card preview"
            >
              <div className="flex items-center justify-between gap-2 border-b pb-2.5" style={{ borderColor: palette.line }}>
                <span className="text-[10px] font-bold tracking-[0.14em] uppercase">
                  {APP_NAME}
                </span>
                <span className="text-[10px] font-semibold uppercase" style={{ color: palette.muted }}>
                  {displayName.trim() || "Stats Recap"} · {new Date().getFullYear()}
                </span>
              </div>

              {template === "recap" ? (
                <div className="my-3 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-semibold tracking-wider uppercase" style={{ color: palette.muted }}>
                      Total time watched
                    </p>
                    <p className={cn("font-display leading-none tabular-nums", format === "16:9" ? "text-4xl" : "text-5xl")}>
                      {hours}h
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Films", value: String(stats.completedMovies) },
                      { label: "Episodes", value: String(stats.watchedEpisodes) },
                      { label: "Streak", value: `${stats.streak}d` },
                      { label: "Tiers", value: `${summary.unlockedTiers}/${summary.totalTiers}` },
                    ].map((k) => (
                      <div
                        key={k.label}
                        className="rounded-xl border px-2.5 py-2"
                        style={{ backgroundColor: palette.surface, borderColor: palette.line }}
                      >
                        <p className="font-display text-lg leading-none tabular-nums">
                          {k.value}
                        </p>
                        <p className="mt-1 text-[9px]" style={{ color: palette.muted }}>
                          {k.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {includeGenres && stats.genres.length > 0 && format !== "16:9" ? (
                    <div className="space-y-1.5">
                      {stats.genres.slice(0, 2).map((g) => (
                        <div key={g.genre} className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="font-semibold">{g.genre}</span>
                            <span style={{ color: palette.muted }}>{g.hours}h</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: palette.line }}>
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${g.percent}%`, backgroundColor: palette.accent }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-1.5 pt-1">
                    {featuredPreview.slice(0, 4).map((m) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={m.id}
                        src={getMilestoneSvgPaths(m.assetGroup, m.slug, m.earnedTier ?? "locked")[svgTheme]}
                        alt={m.name}
                        className="h-9 w-9 object-contain"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="my-3 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-semibold tracking-wider uppercase" style={{ color: palette.muted }}>
                      Milestones &amp; trophies
                    </p>
                    <p className="font-display text-3xl leading-tight tabular-nums">
                      {summary.unlockedTiers} / {summary.totalTiers}
                    </p>
                    <p className="text-[10px]" style={{ color: palette.muted }}>
                      Bronze {summary.bronzeCount} · Silver {summary.silverCount} · Gold {summary.goldCount}
                    </p>
                  </div>

                  <div
                    className={cn(
                      "grid gap-2",
                      format === "16:9" ? "grid-cols-6" : "grid-cols-3",
                    )}
                  >
                    {featuredPreview.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-col items-center rounded-xl border p-2 text-center"
                        style={{ backgroundColor: palette.surface, borderColor: palette.line }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMilestoneSvgPaths(m.assetGroup, m.slug, m.earnedTier ?? "locked")[svgTheme]}
                          alt={m.name}
                          className="h-10 w-10 object-contain"
                        />
                        <p className="mt-1 line-clamp-1 text-[8px] font-semibold">
                          {m.earnedTier ? m.tiers[m.earnedLevel - 1]!.label : m.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[9px]" style={{ color: palette.muted }}>
                <span>Tracked with {APP_NAME}</span>
                <span className="tabular-nums">{hours}h · {stats.streak}d</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

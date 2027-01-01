"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { WatchProviders } from "@/components/signature/WatchProviders";
import type { TitleProgress } from "@/lib/library/selectors";
import type { Title } from "@/lib/library/types";
import { cn } from "@/lib/utils";

export interface PosterCardProps {
  title: Title;
  progress?: TitleProgress;
  favorite?: boolean;
  onFavorite?: (title: Title) => void;
  actionLabel?: string;
  onAction?: (title: Title) => void;
  customAction?: ReactNode;
  badge?: string;
  showGenres?: boolean;
  hideAction?: boolean;
  className?: string;
}

export function PosterCard({
  title,
  progress,
  favorite = false,
  onFavorite,
  actionLabel,
  onAction,
  customAction,
  badge,
  showGenres = false,
  hideAction = false,
  className,
}: PosterCardProps) {
  const detailHref = title.type === "movie" ? `/movie/${title.id}` : `/tv/${title.id}`;
  const percent = progress ? progress.percent : 0;

  return (
    <article
      className={cn(
        "group flex flex-col rounded-[18px] border border-line bg-surface p-2 transition-colors duration-200 hover:border-muted",
        className,
      )}
    >
      <div className="relative">
        <Link
          href={detailHref}
          className="block rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          aria-label={`${title.name}, ${title.year}`}
        >
          <PosterArtwork
            title={title}
            size="w500"
            className="aspect-[2/3] w-full rounded-[12px] transition-transform duration-300 ease-out group-hover:-translate-y-1 motion-reduce:transition-none"
            ariaLabel={`Poster artwork for ${title.name}`}
          >
            {badge ? (
              <span className="poster-badge absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                {badge}
              </span>
            ) : title.art.eyebrow ? (
              <span className="poster-badge absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                {title.art.eyebrow}
              </span>
            ) : null}
          </PosterArtwork>
        </Link>

        {onFavorite ? (
          <button
            type="button"
            onClick={() => onFavorite(title)}
            aria-label={
              favorite
                ? `Remove ${title.name} from favorites`
                : `Add ${title.name} to favorites`
            }
            aria-pressed={favorite}
            className="poster-badge absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full backdrop-blur-sm transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Heart
              size={16}
              strokeWidth={1.9}
              aria-hidden="true"
              className={favorite ? "fill-accent text-accent" : ""}
            />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <Link
          href={detailHref}
          className="break-words text-sm font-semibold leading-snug text-text hover:underline"
        >
          {title.name}
        </Link>

        <p className="mt-0.5 truncate type-small text-muted">
          {title.director_or_creator?.trim() || "N/A"}
        </p>

        <div className="mt-1 flex items-center justify-between gap-2 type-small text-muted">
          <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>{title.year}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Star
                size={12}
                strokeWidth={2}
                className="fill-star text-star"
                aria-hidden="true"
              />
              <span className="tabular-nums">{title.rating.toFixed(1)}</span>
            </span>
            {progress && progress.total > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {progress.watched}/{progress.total}
                </span>
              </>
            ) : null}
          </p>
          <WatchProviders
            providers={title.watch_providers}
            compact
            max={3}
            className="shrink-0"
          />
        </div>

        {showGenres && title.genres.length > 0 ? (
          <p className="mt-1 truncate type-small text-muted">
            {title.genres.slice(0, 2).join(" · ")}
          </p>
        ) : null}

        <div className="mt-auto pt-3">
          <div
            className="h-1 w-full overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progress for ${title.name}`}
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {customAction ? (
          <div className="mt-3">{customAction}</div>
        ) : actionLabel ? (
          <button
            type="button"
            onClick={() => onAction?.(title)}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-full border border-line bg-bg text-[13px] font-medium text-text transition-colors hover:border-text hover:bg-bg/80"
          >
            {actionLabel}
          </button>
        ) : hideAction ? null : (
          <Link
            href={detailHref}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-full border border-line bg-bg text-[13px] font-medium text-text transition-colors hover:border-text"
          >
            {percent >= 100
              ? "Watched"
              : percent > 0
                ? "Continue"
                : "View title"}
          </Link>
        )}
      </div>
    </article>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Title } from "@/lib/library/types";
import {
  getTmdbBackdropUrl,
  getTmdbPosterUrl,
  type TmdbBackdropSize,
  type TmdbPosterSize,
} from "@/lib/tmdb/images";
import { cn } from "@/lib/utils";

export interface PosterArtworkProps {
  title: Title;
  variant?: "poster" | "backdrop";
  size?: TmdbPosterSize | TmdbBackdropSize;
  className?: string;
  children?: ReactNode;
  ariaLabel?: string;
  priority?: boolean;
}

export function PosterArtwork({
  title,
  variant = "poster",
  size,
  className,
  children,
  ariaLabel,
  priority = false,
}: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const imageUrl =
    variant === "backdrop"
      ? getTmdbBackdropUrl(
          title.backdrop_path ?? title.poster_path,
          (size as TmdbBackdropSize) ?? "w1280",
        ) ?? getTmdbPosterUrl(title.poster_path, "w780")
      : getTmdbPosterUrl(
          title.poster_path,
          (size as TmdbPosterSize) ?? "w500",
        );

  useEffect(() => {
    setImgFailed(false);
    if (
      imgRef.current &&
      imgRef.current.complete &&
      imgRef.current.naturalWidth > 0
    ) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [imageUrl]);

  const showImage = Boolean(imageUrl) && !imgFailed;
  const showPlaceholder = !showImage || !imgLoaded;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-surface",
        className,
      )}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
    >
      {showPlaceholder ? (
        <>
          <img
            src="/poster-placeholder-light.svg"
            alt=""
            loading="eager"
            decoding="sync"
            aria-hidden="true"
            className="absolute inset-0 z-[1] h-full w-full object-cover dark:hidden"
          />
          <img
            src="/poster-placeholder-dark.svg"
            alt=""
            loading="eager"
            decoding="sync"
            aria-hidden="true"
            className="absolute inset-0 z-[1] hidden h-full w-full object-cover dark:block"
          />
        </>
      ) : null}
      {showImage ? (
        <img
          ref={imgRef}
          src={imageUrl!}
          alt={ariaLabel ?? title.name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          className={cn(
            "absolute inset-0 z-[1] h-full w-full object-cover transition-opacity duration-300",
            imgLoaded ? "opacity-100" : "opacity-0",
          )}
        />
      ) : null}
      {children ? <div className="relative z-[2] h-full w-full">{children}</div> : null}
    </div>
  );
}

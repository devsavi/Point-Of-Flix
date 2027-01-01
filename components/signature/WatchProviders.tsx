"use client";

import { useState } from "react";
import { getTmdbLogoUrl } from "@/lib/tmdb/images";
import type { WatchProvider } from "@/lib/library/types";
import { cn } from "@/lib/utils";

function ProviderItem({
  provider,
  compact = false,
}: {
  provider: WatchProvider;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoUrl = getTmdbLogoUrl(provider.logo_path, "w92");

  if (compact) {
    if (!logoUrl || imgFailed) return null;
    return (
      <img
        src={logoUrl}
        alt={provider.provider_name}
        title={provider.provider_name}
        width={18}
        height={18}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="h-[18px] w-[18px] shrink-0 rounded-[4px] object-cover"
      />
    );
  }

  return (
    <span
      title={provider.provider_name}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-text"
    >
      {logoUrl && !imgFailed ? (
        <img
          src={logoUrl}
          alt={provider.provider_name}
          width={20}
          height={20}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-5 w-5 shrink-0 rounded-[5px] object-cover"
        />
      ) : null}
      <span className="max-w-[140px] truncate">{provider.provider_name}</span>
    </span>
  );
}

export function WatchProviders({
  providers,
  link,
  compact = false,
  max,
  className,
}: {
  providers?: WatchProvider[];
  link?: string | null;
  compact?: boolean;
  max?: number;
  className?: string;
}) {
  if (!providers || providers.length === 0) return null;
  const visible = typeof max === "number" ? providers.slice(0, max) : providers;
  if (visible.length === 0) return null;

  const content = (
    <span
      className={cn(
        "inline-flex items-center",
        compact ? "gap-1" : "flex-wrap gap-x-3.5 gap-y-1.5",
        className,
      )}
    >
      {visible.map((provider) => (
        <ProviderItem
          key={provider.provider_id}
          provider={provider}
          compact={compact}
        />
      ))}
    </span>
  );

  if (link && !compact) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        aria-label="View watch providers on TMDB"
        className="inline-flex flex-wrap items-center gap-x-3.5 gap-y-1.5 transition-opacity hover:opacity-80"
      >
        {content}
      </a>
    );
  }

  return content;
}

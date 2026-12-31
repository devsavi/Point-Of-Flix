"use client";

import { listAccentClassName } from "@/lib/library/art";
import type { ListColorKey } from "@/lib/library/types";
import { cn } from "@/lib/utils";

export const LIST_ICON_OPTIONS = [
  { key: "action", label: "Action" },
  { key: "adventure", label: "Action & Adventure" },
  { key: "compass", label: "Adventure" },
  { key: "animation", label: "Animation" },
  { key: "comedy", label: "Comedy" },
  { key: "reels", label: "Crime" },
  { key: "drama", label: "Drama" },
  { key: "fantasy", label: "Fantasy" },
  { key: "horror", label: "Horror" },
  { key: "mystery", label: "Mystery" },
  { key: "romance", label: "Romance" },
  { key: "scifi", label: "Sci-Fi & Fantasy" },
  { key: "rocket", label: "Science Fiction" },
  { key: "thriller", label: "Thriller" },
  { key: "western", label: "War" },
] as const;

export type ListIconKey = (typeof LIST_ICON_OPTIONS)[number]["key"];

export const DEFAULT_LIST_ICON: ListIconKey = "action";

const LEGACY_EMOJI_MAP: Record<string, ListIconKey> = {
  "🎬": "reels",
  "🌙": "fantasy",
  "☕": "comedy",
  "🏆": "western",
  "🚀": "rocket",
  "🌧️": "mystery",
  "📚": "mystery",
  "🎧": "reels",
  "🔥": "action",
  "🌿": "adventure",
  "🎭": "drama",
  "✨": "scifi",
};

const VALID_ICON_KEYS = new Set<string>(LIST_ICON_OPTIONS.map((o) => o.key));

export function resolveListIconKey(value: string | undefined | null): ListIconKey {
  if (!value) return DEFAULT_LIST_ICON;
  if (VALID_ICON_KEYS.has(value)) return value as ListIconKey;
  return LEGACY_EMOJI_MAP[value] ?? DEFAULT_LIST_ICON;
}

const ACCENT = "var(--list-color, var(--accent))";
const INK = "var(--text)";
const BASE = "var(--surface)";
const CONTRAST = "var(--bg)";

function renderIconPaths(key: ListIconKey) {
  switch (key) {
    case "action":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M48 8l8 14 17-6-4 18 13 8-14 8 4 18-16-6-8 12-8-12-16 6 4-18-14-8 13-8-4-18 17 6z"
            fill={BASE}
          />
          <path
            d="M51 25L39 43h8l-3 13 13-19h-8z"
            fill={ACCENT}
            stroke={ACCENT}
          />
        </g>
      );
    case "adventure":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 68l24-38 12 18 10-12 30 32z" fill={BASE} />
          <path d="M26 43l8 6 7-7" />
          <path d="M56 36V10" />
          <path
            d="M56 11h18l-5 7 5 7H56z"
            fill={ACCENT}
            stroke={ACCENT}
          />
        </g>
      );
    case "compass":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="48" cy="40" r="30" fill={BASE} />
          <path d="M48 15v5M48 60v5M23 40h5M68 40h5" />
          <path
            d="M60 28L53 45 43 35z"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <path d="M36 52l7-17 10 10z" fill={BASE} />
        </g>
      );
    case "animation":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 68h72" opacity=".2" strokeWidth="5" />
          <path
            d="M16 56C22 22 38 22 44 60C48 40 54 34 60 34"
            strokeDasharray="1 7"
          />
          <ellipse cx="44" cy="63" rx="10" ry="6" fill={BASE} />
          <circle
            cx="68"
            cy="30"
            r="14"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <path d="M62 26a8 8 0 0 1 6-4" stroke={CONTRAST} />
        </g>
      );
    case "comedy":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="48" cy="40" r="30" fill={BASE} />
          <path d="M33 33q5-7 10 0M53 33q5-7 10 0" />
          <path
            d="M31 45h34c-2 12-8 18-17 18s-15-6-17-18z"
            fill={ACCENT}
            stroke={ACCENT}
          />
        </g>
      );
    case "reels":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="31" cy="48" r="18" fill={BASE} />
          <circle cx="31" cy="48" r="11" />
          <circle cx="65" cy="48" r="18" fill={BASE} />
          <circle cx="65" cy="48" r="11" />
          <path
            d="M36 31c3-13 21-13 24 0"
            stroke={ACCENT}
            strokeWidth="5"
            strokeDasharray="4 8"
          />
        </g>
      );
    case "drama":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M44 12h36v24c0 14-8 22-18 22s-18-8-18-22z"
            fill={BASE}
            transform="rotate(10 62 35)"
          />
          <path
            d="M16 22h38v26c0 15-9 23-19 23s-19-8-19-23z"
            fill={ACCENT}
            stroke={ACCENT}
            transform="rotate(-8 35 46)"
          />
          <g stroke={CONTRAST} transform="rotate(-8 35 46)">
            <path d="M24 39l7-3M46 39l-7-3M27 60q8-9 16 0" />
          </g>
          <path d="M63 29h6M61 45q6 3 11 0" />
        </g>
      );
    case "fantasy":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M20 68V32h12v12h8V24h16v20h8V32h12v36z"
            fill={BASE}
          />
          <path d="M18 32l8-14 8 14M62 32l8-14 8 14M38 24L48 8l10 16" />
          <path
            d="M42 68V58a6 6 0 0 1 12 0v10z"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <path d="M12 68h72" />
        </g>
      );
    case "horror":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M24 68V36c0-16 10-26 24-26s24 10 24 26v32l-8-6-8 6-8-6-8 6-8-6z"
            fill={BASE}
          />
          <ellipse
            cx="39"
            cy="34"
            rx="4"
            ry="6"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <ellipse
            cx="57"
            cy="34"
            rx="4"
            ry="6"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <ellipse
            cx="48"
            cy="50"
            rx="6"
            ry="7"
            fill={ACCENT}
            stroke={ACCENT}
          />
        </g>
      );
    case "mystery":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="42" cy="36" r="26" fill={BASE} />
          <path d="M61 55l19 17" strokeWidth="6" />
          <path
            d="M34 29c0-11 17-11 17 0 0 7-9 7-9 15"
            stroke={ACCENT}
            strokeWidth="5"
          />
          <circle
            cx="42"
            cy="52"
            r="2"
            fill={ACCENT}
            stroke={ACCENT}
          />
        </g>
      );
    case "romance":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M38 66C10 48 10 34 14 27c5-10 19-10 24 1 5-11 19-11 24-1 4 7 4 21-24 39z"
            fill={BASE}
          />
          <path
            d="M62 46C44 34 44 25 47 20c3-7 12-7 15 1 3-8 12-8 15-1 3 5 3 14-15 26z"
            fill={ACCENT}
            stroke={ACCENT}
          />
        </g>
      );
    case "scifi":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle
            cx="48"
            cy="42"
            r="21"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <path d="M28 36C10 42 10 54 22 56c16 3 48-8 58-20 7-10-2-15-12-13" />
          <path d="M20 13v10M15 18h10" stroke={ACCENT} />
          <path d="M74 59v10M69 64h10" stroke={ACCENT} />
          <circle cx="80" cy="14" r="2" />
        </g>
      );
    case "rocket":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <g transform="rotate(45 48 40)">
            <path
              d="M40 52L30 62V46l10-8zM56 52l10 10V46l-10-8z"
              fill={BASE}
            />
            <path
              d="M48 8c10 9 12 26 8 48H40c-4-22-2-39 8-48z"
              fill={BASE}
            />
            <circle
              cx="48"
              cy="31"
              r="6"
              fill={ACCENT}
              stroke={ACCENT}
            />
            <path
              d="M43 62q0 8 5 14 5-6 5-14z"
              fill={ACCENT}
              stroke={ACCENT}
            />
          </g>
          <path d="M20 16v8M16 20h8" stroke={ACCENT} />
        </g>
      );
    case "thriller":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="12" y="14" width="72" height="52" rx="12" fill={BASE} />
          <path
            d="M20 42h14l6-16 10 30 8-22 4 8h14"
            stroke={ACCENT}
            strokeWidth="4"
          />
          <path d="M36 74h24" opacity=".2" strokeWidth="5" />
        </g>
      );
    case "western":
      return (
        <g
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M18 52c0-22 12-36 30-36s30 14 30 36z"
            fill={BASE}
          />
          <path
            d="M10 52h76v4c0 3-2 5-5 5H15c-3 0-5-2-5-5z"
            fill={BASE}
          />
          <path
            d="M48 25l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z"
            fill={ACCENT}
            stroke={ACCENT}
          />
          <path d="M26 61c4 12 40 12 44 0" />
        </g>
      );
  }
}

export function ListIcon({
  icon,
  color,
  className,
}: {
  icon: string;
  color?: ListColorKey;
  className?: string;
}) {
  const key = resolveListIconKey(icon);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      aria-hidden="true"
      className={cn(color && listAccentClassName(color), "shrink-0", className)}
    >
      {renderIconPaths(key)}
    </svg>
  );
}

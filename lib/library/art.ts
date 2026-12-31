import type { ListColorKey, PosterArt } from "@/lib/library/types";

export function posterClassName(art: PosterArt): string {
  return `poster-art poster-pal-${art.palette} poster-motif-${art.motif}`;
}

export function listSwatchClassName(color: ListColorKey): string {
  switch (color) {
    case "violet":
      return "list-swatch-violet";
    case "rose":
      return "list-swatch-rose";
    case "indigo":
      return "list-swatch-indigo";
    case "amber":
      return "list-swatch-amber";
    case "emerald":
      return "list-swatch-emerald";
    case "slate":
      return "list-swatch-slate";
    case "teal":
      return "list-swatch-teal";
    case "sky":
      return "list-swatch-sky";
    case "crimson":
      return "list-swatch-crimson";
    case "olive":
      return "list-swatch-olive";
  }
}

export function listAccentClassName(color: ListColorKey): string {
  switch (color) {
    case "violet":
      return "list-accent-violet";
    case "rose":
      return "list-accent-rose";
    case "indigo":
      return "list-accent-indigo";
    case "amber":
      return "list-accent-amber";
    case "emerald":
      return "list-accent-emerald";
    case "slate":
      return "list-accent-slate";
    case "teal":
      return "list-accent-teal";
    case "sky":
      return "list-accent-sky";
    case "crimson":
      return "list-accent-crimson";
    case "olive":
      return "list-accent-olive";
  }
}

export const LIST_COLOR_OPTIONS: readonly {
  key: ListColorKey;
  label: string;
}[] = [
  { key: "violet", label: "Violet" },
  { key: "rose", label: "Rose" },
  { key: "indigo", label: "Indigo" },
  { key: "amber", label: "Amber" },
  { key: "emerald", label: "Emerald" },
  { key: "slate", label: "Slate" },
  { key: "teal", label: "Teal" },
  { key: "sky", label: "Sky" },
  { key: "crimson", label: "Crimson" },
  { key: "olive", label: "Olive" },
] as const;

/**
 * Resolves CSS custom properties for canvas-based share card rendering so
 * exported PNGs match the active theme tokens without hard-coded hex values.
 */
export function resolvePosterColors(art: PosterArt): {
  a: string;
  b: string;
  c: string;
} {
  if (typeof window === "undefined") {
    return { a: "", b: "", c: "" };
  }
  const styles = getComputedStyle(document.documentElement);
  return {
    a: styles.getPropertyValue(`--art-${art.palette}-a`).trim(),
    b: styles.getPropertyValue(`--art-${art.palette}-b`).trim(),
    c: styles.getPropertyValue(`--art-${art.palette}-c`).trim(),
  };
}

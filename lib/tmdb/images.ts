export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export type TmdbPosterSize = "w185" | "w342" | "w500" | "w780" | "original";
export type TmdbBackdropSize = "w780" | "w1280" | "original";
export type TmdbProfileSize = "w45" | "w185" | "h632" | "original";
export type TmdbStillSize = "w92" | "w185" | "w300" | "original";
export type TmdbLogoSize = "w45" | "w92" | "w154" | "w185" | "original";

export function getTmdbPosterUrl(
  posterPath: string | null | undefined,
  size: TmdbPosterSize = "w500",
): string | null {
  if (!posterPath) return null;
  if (posterPath.startsWith("http://") || posterPath.startsWith("https://")) {
    return posterPath;
  }
  const normalized = posterPath.startsWith("/") ? posterPath : `/${posterPath}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}

export function getTmdbBackdropUrl(
  backdropPath: string | null | undefined,
  size: TmdbBackdropSize = "w1280",
): string | null {
  if (!backdropPath) return null;
  if (backdropPath.startsWith("http://") || backdropPath.startsWith("https://")) {
    return backdropPath;
  }
  const normalized = backdropPath.startsWith("/") ? backdropPath : `/${backdropPath}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}

export function getTmdbProfileUrl(
  profilePath: string | null | undefined,
  size: TmdbProfileSize = "w185",
): string | null {
  if (!profilePath) return null;
  if (profilePath.startsWith("http://") || profilePath.startsWith("https://")) {
    return profilePath;
  }
  const normalized = profilePath.startsWith("/") ? profilePath : `/${profilePath}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}

export function getTmdbStillUrl(
  stillPath: string | null | undefined,
  size: TmdbStillSize = "w300",
): string | null {
  if (!stillPath) return null;
  if (stillPath.startsWith("http://") || stillPath.startsWith("https://")) {
    return stillPath;
  }
  const normalized = stillPath.startsWith("/") ? stillPath : `/${stillPath}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}

export function getTmdbLogoUrl(
  logoPath: string | null | undefined,
  size: TmdbLogoSize = "w92",
): string | null {
  if (!logoPath) return null;
  if (logoPath.startsWith("http://") || logoPath.startsWith("https://")) {
    return logoPath;
  }
  const normalized = logoPath.startsWith("/") ? logoPath : `/${logoPath}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}

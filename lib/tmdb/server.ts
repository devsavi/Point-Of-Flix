import type {
  CastMember,
  Episode,
  MediaType,
  PosterArt,
  PosterMotif,
  PosterPalette,
  Season,
  Title,
} from "@/lib/library/types";

const TMDB_API_BASE = "https://api.themoviedb.org/3";

const PALETTES: PosterPalette[] = [
  "noir",
  "dusk",
  "sea",
  "amber",
  "sage",
  "cobalt",
  "crimson",
  "ochre",
  "plum",
  "clay",
  "ice",
  "ink",
];

const MOTIFS: PosterMotif[] = [
  "eclipse",
  "horizon",
  "prism",
  "arch",
  "stripes",
  "orbit",
  "sunburst",
];

const MOVIE_GENRES: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

const TV_GENRES: Record<number, string> = {
  10759: "Action & Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  10762: "Kids",
  9648: "Mystery",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
  37: "Western",
};

function getAuthHeadersAndParams(): {
  headers: Record<string, string>;
  apiKeyParam: string | null;
} {
  const token = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  const apiKey = process.env.TMDB_API_KEY?.trim();

  if (token) {
    return {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      apiKeyParam: null,
    };
  }

  if (apiKey) {
    return {
      headers: { Accept: "application/json" },
      apiKeyParam: apiKey,
    };
  }

  throw new Error(
    "TMDB credentials are not configured. Set TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY in .env.local.",
  );
}

async function tmdbFetch<T>(
  path: string,
  query: Record<string, string | number | undefined> = {},
  revalidate = 3600,
): Promise<T> {
  const { headers, apiKeyParam } = getAuthHeadersAndParams();
  const url = new URL(`${TMDB_API_BASE}${path}`);
  if (apiKeyParam) {
    url.searchParams.set("api_key", apiKeyParam);
  }
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const res = await fetch(url.toString(), {
    headers,
    next: { revalidate },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB request failed (${res.status}) for ${path}: ${text}`);
  }

  return (await res.json()) as T;
}

function makeArt(tmdbId: number, type: MediaType, eyebrow?: string): PosterArt {
  return {
    palette: PALETTES[Math.abs(tmdbId) % PALETTES.length]!,
    motif: MOTIFS[Math.abs(tmdbId * 7) % MOTIFS.length]!,
    eyebrow: eyebrow ?? (type === "movie" ? "Film" : "Series"),
  };
}

const langNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" });
  } catch {
    return null;
  }
})();

function formatLanguage(code: string | undefined): string {
  if (!code) return "English";
  try {
    return langNames?.of(code) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

function extractYear(dateStr: string | undefined): number {
  if (!dateStr) return new Date().getFullYear();
  const y = Number(dateStr.slice(0, 4));
  return Number.isFinite(y) && y > 1800 ? y : new Date().getFullYear();
}

function mapStatus(
  rawStatus: string | undefined,
  type: MediaType,
): Title["status"] {
  if (type === "movie") return "Released";
  const lower = (rawStatus ?? "").toLowerCase();
  if (lower.includes("returning")) return "Returning Series";
  if (lower.includes("ended") || lower.includes("canceled")) return "Ended";
  if (lower.includes("miniseries") || lower.includes("mini")) return "Mini-Series";
  return "Returning Series";
}

function roundRating(vote: number | undefined): number {
  if (typeof vote !== "number" || !Number.isFinite(vote)) return 0;
  return Math.round(vote * 10) / 10;
}

interface TmdbListItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  original_language?: string;
  origin_country?: string[];
  poster_path?: string | null;
  backdrop_path?: string | null;
}

interface TmdbCredits {
  cast?: {
    id: number;
    name: string;
    character?: string;
    profile_path?: string | null;
  }[];
  crew?: { id: number; name: string; job?: string; department?: string }[];
}

interface TmdbImagesResponse {
  backdrops?: { file_path?: string | null }[];
}

interface TmdbMovieDetail {
  id: number;
  title: string;
  original_title?: string;
  tagline?: string;
  overview?: string;
  release_date?: string;
  vote_average?: number;
  genres?: { id: number; name: string }[];
  runtime?: number | null;
  original_language?: string;
  production_countries?: { iso_3166_1: string; name: string }[];
  status?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  credits?: TmdbCredits;
  images?: TmdbImagesResponse;
}

interface TmdbSeasonSummary {
  season_number: number;
  name: string;
  episode_count: number;
}

interface TmdbTvDetail {
  id: number;
  name: string;
  original_name?: string;
  tagline?: string;
  overview?: string;
  first_air_date?: string;
  vote_average?: number;
  genres?: { id: number; name: string }[];
  episode_run_time?: number[];
  original_language?: string;
  origin_country?: string[];
  production_countries?: { iso_3166_1: string; name: string }[];
  status?: string;
  type?: string;
  created_by?: { id: number; name: string }[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  seasons?: TmdbSeasonSummary[];
  last_episode_to_air?: { runtime?: number | null } | null;
  credits?: TmdbCredits;
  images?: TmdbImagesResponse;
}

interface TmdbSeasonDetail {
  season_number: number;
  name: string;
  episodes?: {
    id: number;
    season_number: number;
    episode_number: number;
    name: string;
    overview?: string;
    runtime?: number | null;
    air_date?: string | null;
  }[];
}

function mapCast(credits: TmdbCredits | undefined): CastMember[] {
  return (credits?.cast ?? []).slice(0, 8).map((c) => ({
    id: `tmdb-cast-${c.id}`,
    name: c.name,
    character: c.character?.trim() || "Cast",
    profile_path: c.profile_path ?? null,
  }));
}

function mapGalleryImages(
  images: TmdbImagesResponse | undefined,
  fallbackBackdrop?: string | null,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of images?.backdrops ?? []) {
    const path = item.file_path?.trim();
    if (!path || seen.has(path)) continue;
    seen.add(path);
    result.push(path);
    if (result.length >= 12) break;
  }
  if (result.length === 0 && fallbackBackdrop) {
    result.push(fallbackBackdrop);
  }
  return result;
}

function mapMovieDetail(data: TmdbMovieDetail, trendingRank?: number): Title {
  const director =
    data.credits?.crew?.find((c) => c.job === "Director")?.name ??
    data.credits?.crew?.find((c) => c.department === "Directing")?.name ??
    "N/A";
  const releaseDate = data.release_date || "";
  const rating = roundRating(data.vote_average);
  const country =
    data.production_countries?.map((c) => c.iso_3166_1).slice(0, 2).join(" / ") ||
    "International";

  return {
    id: `tmdb-movie-${data.id}`,
    tmdb_id: data.id,
    type: "movie",
    name: data.title,
    original_name:
      data.original_title && data.original_title !== data.title
        ? data.original_title
        : undefined,
    tagline: data.tagline?.trim() || "Featured film on TMDB.",
    overview: data.overview?.trim() || "No synopsis available yet.",
    release_date: releaseDate,
    year: extractYear(releaseDate),
    vote_average: rating,
    rating,
    genres: (data.genres ?? []).map((g) => g.name).slice(0, 4),
    runtime: data.runtime && data.runtime > 0 ? data.runtime : 110,
    language: formatLanguage(data.original_language),
    country,
    status: "Released",
    director_or_creator: director,
    poster_path: data.poster_path ?? null,
    backdrop_path: data.backdrop_path ?? null,
    gallery_images: mapGalleryImages(data.images, data.backdrop_path),
    art: makeArt(data.id, "movie", "Feature film"),
    cast: mapCast(data.credits),
    trending_rank: trendingRank,
  };
}

function mapSeasonDetail(
  titleId: string,
  season: TmdbSeasonDetail,
  fallbackRuntime: number,
): Season {
  const episodes: Episode[] = (season.episodes ?? []).map((ep) => ({
    id: `${titleId}-s${ep.season_number}e${ep.episode_number}`,
    season_number: ep.season_number,
    episode_number: ep.episode_number,
    name: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview?.trim() || "Episode overview coming soon.",
    runtime: ep.runtime && ep.runtime > 0 ? ep.runtime : fallbackRuntime,
    air_date: ep.air_date ?? "",
  }));
  return {
    season_number: season.season_number,
    name: season.name || `Season ${season.season_number}`,
    episodes,
  };
}

function mapTvDetail(
  data: TmdbTvDetail,
  seasons: Season[],
  trendingRank?: number,
): Title {
  const titleId = `tmdb-tv-${data.id}`;
  const creator =
    data.created_by?.[0]?.name ??
    data.credits?.crew?.find((c) => c.job === "Executive Producer")?.name ??
    "N/A";
  const firstAirDate = data.first_air_date || "";
  const rating = roundRating(data.vote_average);
  const avgRuntime =
    data.episode_run_time?.[0] ||
    data.last_episode_to_air?.runtime ||
    seasons
      .flatMap((s) => s.episodes)
      .find((e) => e.runtime > 0)?.runtime ||
    48;
  const country =
    data.production_countries?.map((c) => c.iso_3166_1).slice(0, 2).join(" / ") ||
    data.origin_country?.slice(0, 2).join(" / ") ||
    "International";

  return {
    id: titleId,
    tmdb_id: data.id,
    type: "tv",
    name: data.name,
    original_name:
      data.original_name && data.original_name !== data.name
        ? data.original_name
        : undefined,
    tagline: data.tagline?.trim() || "Series on TMDB.",
    overview: data.overview?.trim() || "No synopsis available yet.",
    release_date: firstAirDate,
    year: extractYear(firstAirDate),
    vote_average: rating,
    rating,
    genres: (data.genres ?? []).map((g) => g.name).slice(0, 4),
    runtime: avgRuntime,
    language: formatLanguage(data.original_language),
    country,
    status: mapStatus(data.type || data.status, "tv"),
    director_or_creator: creator,
    poster_path: data.poster_path ?? null,
    backdrop_path: data.backdrop_path ?? null,
    gallery_images: mapGalleryImages(data.images, data.backdrop_path),
    art: makeArt(
      data.id,
      "tv",
      data.type?.toLowerCase().includes("mini") ? "Limited series" : "Series",
    ),
    cast: mapCast(data.credits),
    seasons,
    trending_rank: trendingRank,
  };
}

function mapListItemFallback(item: TmdbListItem, type: MediaType): Title {
  const isMovie = type === "movie";
  const dateStr = isMovie ? item.release_date || "" : item.first_air_date || "";
  const genreMap = isMovie ? MOVIE_GENRES : TV_GENRES;
  const genres = (item.genre_ids ?? [])
    .map((id) => genreMap[id])
    .filter((g): g is string => Boolean(g))
    .slice(0, 3);
  const rating = roundRating(item.vote_average);
  const name = (isMovie ? item.title : item.name) ?? "Untitled";
  const original = isMovie ? item.original_title : item.original_name;

  return {
    id: `tmdb-${type}-${item.id}`,
    tmdb_id: item.id,
    type,
    name,
    original_name: original && original !== name ? original : undefined,
    tagline: isMovie ? "Film on TMDB." : "Series on TMDB.",
    overview: item.overview?.trim() || "No synopsis available yet.",
    release_date: dateStr,
    year: extractYear(dateStr),
    vote_average: rating,
    rating,
    genres: genres.length > 0 ? genres : [isMovie ? "Film" : "Series"],
    runtime: isMovie ? 110 : 48,
    language: formatLanguage(item.original_language),
    country: item.origin_country?.slice(0, 2).join(" / ") || "International",
    status: isMovie ? "Released" : "Returning Series",
    director_or_creator: "N/A",
    poster_path: item.poster_path ?? null,
    backdrop_path: item.backdrop_path ?? null,
    art: makeArt(item.id, type),
    cast: [],
    seasons: isMovie
      ? undefined
      : [
          {
            season_number: 1,
            name: "Season 1",
            episodes: [],
          },
        ],
  };
}

export async function fetchTmdbTitleDetail(
  type: MediaType,
  tmdbId: number,
  options: { maxSeasons?: number; trendingRank?: number } = {},
): Promise<Title> {
  const maxSeasons = options.maxSeasons ?? 5;

  if (type === "movie") {
    const data = await tmdbFetch<TmdbMovieDetail>(`/movie/${tmdbId}`, {
      append_to_response: "credits,images",
      include_image_language: "en,null",
      language: "en-US",
    });
    return mapMovieDetail(data, options.trendingRank);
  }

  const data = await tmdbFetch<TmdbTvDetail>(`/tv/${tmdbId}`, {
    append_to_response: "credits,images",
    include_image_language: "en,null",
    language: "en-US",
  });

  const regularSeasons = (data.seasons ?? [])
    .filter((s) => s.season_number >= 1 && s.episode_count > 0)
    .slice(0, maxSeasons);

  const fallbackRuntime =
    data.episode_run_time?.[0] || data.last_episode_to_air?.runtime || 48;
  const titleId = `tmdb-tv-${data.id}`;

  const seasonResults = await Promise.allSettled(
    regularSeasons.map((s) =>
      tmdbFetch<TmdbSeasonDetail>(`/tv/${tmdbId}/season/${s.season_number}`, {
        language: "en-US",
      }),
    ),
  );

  const seasons: Season[] = seasonResults
    .filter(
      (r): r is PromiseFulfilledResult<TmdbSeasonDetail> =>
        r.status === "fulfilled",
    )
    .map((r) => mapSeasonDetail(titleId, r.value, fallbackRuntime))
    .filter((s) => s.episodes.length > 0);

  return mapTvDetail(data, seasons, options.trendingRank);
}

/**
 * Fetches trending movies and TV shows from TMDB and enriches them with
 * full details, credits, and season/episode lists.
 */
export async function fetchTmdbCatalog(): Promise<Title[]> {
  const [moviesRes, tvRes] = await Promise.all([
    tmdbFetch<{ results: TmdbListItem[] }>("/trending/movie/week", {
      language: "en-US",
    }),
    tmdbFetch<{ results: TmdbListItem[] }>("/trending/tv/week", {
      language: "en-US",
    }),
  ]);

  const topMovies = (moviesRes.results ?? [])
    .filter((m) => m.poster_path)
    .slice(0, 12);
  const topTv = (tvRes.results ?? [])
    .filter((t) => t.poster_path)
    .slice(0, 12);

  // Interleave movies and TV shows so trending ranks feel balanced
  const ordered: { type: MediaType; item: TmdbListItem; rank: number }[] = [];
  const maxLen = Math.max(topMovies.length, topTv.length);
  let rank = 1;
  for (let i = 0; i < maxLen; i++) {
    if (topTv[i]) {
      ordered.push({ type: "tv", item: topTv[i]!, rank: rank++ });
    }
    if (topMovies[i]) {
      ordered.push({ type: "movie", item: topMovies[i]!, rank: rank++ });
    }
  }

  const enriched = await Promise.allSettled(
    ordered.map((entry) =>
      fetchTmdbTitleDetail(entry.type, entry.item.id, {
        maxSeasons: 2,
        trendingRank: entry.rank,
      }),
    ),
  );

  const titles: Title[] = [];
  enriched.forEach((result, idx) => {
    const entry = ordered[idx]!;
    if (result.status === "fulfilled") {
      titles.push(result.value);
    } else {
      const fallback = mapListItemFallback(entry.item, entry.type);
      fallback.trending_rank = entry.rank;
      titles.push(fallback);
    }
  });

  return titles;
}

export interface TmdbPaginatedResult {
  titles: Title[];
  page: number;
  totalPages: number;
  totalResults: number;
}

/**
 * Fetches a page of trending movies and/or TV shows from TMDB for browsing/load more.
 */
export async function fetchTmdbDiscover(
  type: "all" | "movie" | "tv" = "all",
  page = 1,
): Promise<TmdbPaginatedResult> {
  const safePage = Math.max(1, Math.floor(page) || 1);

  if (type === "movie" || type === "tv") {
    const res = await tmdbFetch<{
      results: TmdbListItem[];
      page?: number;
      total_pages?: number;
      total_results?: number;
    }>(
      `/trending/${type}/week`,
      { language: "en-US", page: safePage },
      600,
    );
    const titles = (res.results ?? [])
      .filter((item) => item.poster_path)
      .map((item) => mapListItemFallback(item, type));
    return {
      titles,
      page: res.page ?? safePage,
      totalPages: Math.min(res.total_pages ?? safePage, 500),
      totalResults: res.total_results ?? titles.length,
    };
  }

  const [moviesRes, tvRes] = await Promise.all([
    tmdbFetch<{
      results: TmdbListItem[];
      total_pages?: number;
      total_results?: number;
    }>("/trending/movie/week", { language: "en-US", page: safePage }, 600),
    tmdbFetch<{
      results: TmdbListItem[];
      total_pages?: number;
      total_results?: number;
    }>("/trending/tv/week", { language: "en-US", page: safePage }, 600),
  ]);

  const movies = (moviesRes.results ?? []).filter((m) => m.poster_path);
  const tv = (tvRes.results ?? []).filter((t) => t.poster_path);
  const titles: Title[] = [];
  const maxLen = Math.max(movies.length, tv.length);
  for (let i = 0; i < maxLen; i++) {
    if (tv[i]) titles.push(mapListItemFallback(tv[i]!, "tv"));
    if (movies[i]) titles.push(mapListItemFallback(movies[i]!, "movie"));
  }

  return {
    titles,
    page: safePage,
    totalPages: Math.min(
      Math.max(moviesRes.total_pages ?? safePage, tvRes.total_pages ?? safePage),
      500,
    ),
    totalResults:
      (moviesRes.total_results ?? movies.length) +
      (tvRes.total_results ?? tv.length),
  };
}

/**
 * Searches TMDB for movies and/or TV shows matching the query with pagination.
 */
export async function searchTmdbPaginated(
  query: string,
  type: "all" | "movie" | "tv" = "all",
  page = 1,
): Promise<TmdbPaginatedResult> {
  const trimmed = query.trim();
  const safePage = Math.max(1, Math.floor(page) || 1);
  if (!trimmed) {
    return { titles: [], page: safePage, totalPages: 0, totalResults: 0 };
  }

  const path =
    type === "movie"
      ? "/search/movie"
      : type === "tv"
        ? "/search/tv"
        : "/search/multi";

  const data = await tmdbFetch<{
    results: TmdbListItem[];
    page?: number;
    total_pages?: number;
    total_results?: number;
  }>(
    path,
    {
      query: trimmed,
      include_adult: "false",
      language: "en-US",
      page: safePage,
    },
    300,
  );

  const items = (data.results ?? []).filter((item) => {
    if (type === "all") {
      return item.media_type === "movie" || item.media_type === "tv";
    }
    return true;
  });

  const titles = items.map((item) => {
    const resolvedType: MediaType =
      type === "all"
        ? item.media_type === "tv"
          ? "tv"
          : "movie"
        : type;
    return mapListItemFallback(item, resolvedType);
  });

  return {
    titles,
    page: data.page ?? safePage,
    totalPages: Math.min(data.total_pages ?? safePage, 500),
    totalResults: data.total_results ?? titles.length,
  };
}

/**
 * Searches TMDB for movies and/or TV shows matching the query.
 */
export async function searchTmdb(
  query: string,
  type: "all" | "movie" | "tv" = "all",
): Promise<Title[]> {
  const result = await searchTmdbPaginated(query, type, 1);
  return result.titles;
}

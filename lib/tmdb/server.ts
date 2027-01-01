import type {
  CastMember,
  Episode,
  MediaType,
  PosterArt,
  PosterMotif,
  PosterPalette,
  Season,
  Title,
  WatchProvider,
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

export class TmdbApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "TmdbApiError";
    this.status = status;
  }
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
    throw new TmdbApiError(
      `TMDB request failed (${res.status}) for ${path}: ${text}`,
      res.status,
    );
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
  if (!dateStr) return 0;
  const y = Number(dateStr.slice(0, 4));
  return Number.isFinite(y) && y > 1800 ? y : 0;
}

function mapStatus(
  rawStatus: string | undefined,
  type: MediaType,
  rawType?: string,
): Title["status"] {
  if (type === "movie") return "Released";
  const statusLower = (rawStatus ?? "").toLowerCase();
  const typeLower = (rawType ?? "").toLowerCase();
  if (statusLower.includes("ended") || statusLower.includes("canceled")) {
    return "Ended";
  }
  if (typeLower.includes("miniseries") || typeLower.includes("mini")) {
    return "Mini-Series";
  }
  if (statusLower.includes("returning")) return "Returning Series";
  if (statusLower.includes("miniseries") || statusLower.includes("mini")) {
    return "Mini-Series";
  }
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
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
  original_language?: string;
  origin_country?: string[];
  poster_path?: string | null;
  backdrop_path?: string | null;
}

interface TmdbPersonSearchItem {
  id: number;
  name: string;
  popularity?: number;
  known_for_department?: string;
  known_for?: TmdbListItem[];
}

interface TmdbPersonCreditItem extends TmdbListItem {
  job?: string;
  department?: string;
  character?: string;
}

interface TmdbCombinedCreditsResponse {
  cast?: TmdbPersonCreditItem[];
  crew?: TmdbPersonCreditItem[];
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

interface TmdbWatchProviderEntry {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
}

interface TmdbWatchProvidersCountry {
  link?: string;
  flatrate?: TmdbWatchProviderEntry[];
  free?: TmdbWatchProviderEntry[];
  ads?: TmdbWatchProviderEntry[];
  rent?: TmdbWatchProviderEntry[];
  buy?: TmdbWatchProviderEntry[];
}

interface TmdbWatchProvidersResponse {
  results?: Record<string, TmdbWatchProvidersCountry>;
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
  "watch/providers"?: TmdbWatchProvidersResponse;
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
  "watch/providers"?: TmdbWatchProvidersResponse;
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
    still_path?: string | null;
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

function extractWatchProviders(
  wp: TmdbWatchProvidersResponse | undefined,
): { providers: WatchProvider[]; link: string | null } {
  const results = wp?.results;
  if (!results) return { providers: [], link: null };

  const regionOrder = ["US", "GB", "CA", "AU", "IN"];
  let region: TmdbWatchProvidersCountry | undefined;
  for (const code of regionOrder) {
    const candidate = results[code];
    if (
      candidate &&
      (candidate.flatrate?.length ||
        candidate.free?.length ||
        candidate.ads?.length)
    ) {
      region = candidate;
      break;
    }
  }
  if (!region) {
    region =
      results.US ??
      Object.values(results).find(
        (c) =>
          c &&
          (c.flatrate?.length || c.free?.length || c.ads?.length || c.rent?.length),
      ) ??
      Object.values(results)[0];
  }
  if (!region) return { providers: [], link: null };

  const streamCandidates = [
    ...(region.flatrate ?? []),
    ...(region.free ?? []),
    ...(region.ads ?? []),
  ];
  const rawList =
    streamCandidates.length > 0
      ? streamCandidates
      : [...(region.rent ?? []), ...(region.buy ?? [])];

  const seen = new Set<number>();
  const providers = rawList
    .filter((entry) => {
      if (!entry.provider_name || seen.has(entry.provider_id)) return false;
      seen.add(entry.provider_id);
      return true;
    })
    .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
    .slice(0, 5)
    .map((entry) => ({
      provider_id: entry.provider_id,
      provider_name: entry.provider_name,
      logo_path: entry.logo_path ?? null,
    }));

  return { providers, link: region.link ?? null };
}

function extractDirectorOrCreator(
  type: MediaType,
  credits: TmdbCredits | undefined,
  createdBy?: { id: number; name: string }[],
): string {
  if (type === "movie") {
    return (
      credits?.crew?.find((c) => c.job === "Director")?.name ??
      credits?.crew?.find((c) => c.department === "Directing")?.name ??
      credits?.crew?.find((c) => c.job === "Screenplay" || c.job === "Writer")?.name ??
      "N/A"
    );
  }
  return (
    createdBy?.[0]?.name ??
    credits?.crew?.find((c) => c.job === "Executive Producer")?.name ??
    credits?.crew?.find((c) => c.job === "Director")?.name ??
    "N/A"
  );
}

function mapMovieDetail(data: TmdbMovieDetail, trendingRank?: number): Title {
  const director = extractDirectorOrCreator("movie", data.credits);
  const { providers, link } = extractWatchProviders(data["watch/providers"]);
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
    watch_providers: providers,
    watch_providers_link: link,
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
    still_path: ep.still_path ?? null,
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
  const creator = extractDirectorOrCreator("tv", data.credits, data.created_by);
  const { providers, link } = extractWatchProviders(data["watch/providers"]);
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

  const totalSeasons = (data.seasons ?? []).filter(
    (s) => s.season_number >= 1 && s.episode_count > 0,
  ).length;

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
    status: mapStatus(data.status, "tv", data.type),
    director_or_creator: creator,
    poster_path: data.poster_path ?? null,
    backdrop_path: data.backdrop_path ?? null,
    gallery_images: mapGalleryImages(data.images, data.backdrop_path),
    watch_providers: providers,
    watch_providers_link: link,
    art: makeArt(
      data.id,
      "tv",
      data.type?.toLowerCase().includes("mini") ? "Limited series" : "Series",
    ),
    cast: mapCast(data.credits),
    seasons,
    total_seasons: totalSeasons,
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
      append_to_response: "credits,images,watch/providers",
      include_image_language: "en,null",
      language: "en-US",
    });
    return mapMovieDetail(data, options.trendingRank);
  }

  const data = await tmdbFetch<TmdbTvDetail>(`/tv/${tmdbId}`, {
    append_to_response: "credits,images,watch/providers",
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

async function settleWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      try {
        const value = await fn(items[idx]!);
        results[idx] = { status: "fulfilled", value };
      } catch (reason) {
        results[idx] = { status: "rejected", reason };
      }
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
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

  const enriched = await settleWithConcurrency(ordered, 6, (entry) =>
    fetchTmdbTitleDetail(entry.type, entry.item.id, {
      maxSeasons: 2,
      trendingRank: entry.rank,
    }),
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

async function enrichTitlesWithCardDetails(
  titles: Title[],
  limit = 12,
): Promise<Title[]> {
  if (titles.length === 0) return titles;
  const maxToEnrich = Math.min(titles.length, limit);
  const head = titles.slice(0, maxToEnrich);
  const results = await settleWithConcurrency<Title, TmdbMovieDetail | TmdbTvDetail>(
    head,
    6,
    (title) =>
      title.type === "movie"
        ? tmdbFetch<TmdbMovieDetail>(`/movie/${title.tmdb_id}`, {
            append_to_response: "credits,watch/providers",
            language: "en-US",
          })
        : tmdbFetch<TmdbTvDetail>(`/tv/${title.tmdb_id}`, {
            append_to_response: "credits,watch/providers",
            language: "en-US",
          }),
  );

  return titles.map((title, idx) => {
    const res = results[idx];
    if (!res || res.status !== "fulfilled") return title;
    const detail = res.value;
    const director_or_creator =
      title.type === "movie"
        ? extractDirectorOrCreator("movie", detail.credits)
        : extractDirectorOrCreator(
            "tv",
            detail.credits,
            (detail as TmdbTvDetail).created_by,
          );
    const { providers, link } = extractWatchProviders(detail["watch/providers"]);
    return {
      ...title,
      director_or_creator:
        director_or_creator !== "N/A"
          ? director_or_creator
          : title.director_or_creator,
      watch_providers: providers,
      watch_providers_link: link,
    };
  });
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
    const baseTitles = (res.results ?? [])
      .filter((item) => item.poster_path)
      .map((item) => mapListItemFallback(item, type));
    const titles = await enrichTitlesWithCardDetails(baseTitles);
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
  const baseTitles: Title[] = [];
  const maxLen = Math.max(movies.length, tv.length);
  for (let i = 0; i < maxLen; i++) {
    if (tv[i]) baseTitles.push(mapListItemFallback(tv[i]!, "tv"));
    if (movies[i]) baseTitles.push(mapListItemFallback(movies[i]!, "movie"));
  }
  const titles = await enrichTitlesWithCardDetails(baseTitles);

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

async function fetchPersonCreditsTitles(
  query: string,
  type: "all" | "movie" | "tv",
): Promise<{ titles: Title[]; hasStrongPersonMatch: boolean }> {
  const q = query.toLowerCase();
  const peopleRes = await tmdbFetch<{ results?: TmdbPersonSearchItem[] }>(
    "/search/person",
    {
      query,
      include_adult: "false",
      language: "en-US",
      page: 1,
    },
    300,
  );

  const candidates = (peopleRes.results ?? [])
    .filter((person) => Boolean(person.name))
    .map((person) => {
      const lower = person.name.toLowerCase();
      let score = 0;
      if (lower === q) score = 3;
      else if (lower.startsWith(q)) score = 2;
      else if (lower.includes(q)) score = 1;
      return { person, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.person.popularity ?? 0) - (a.person.popularity ?? 0);
    })
    .slice(0, 2);

  if (candidates.length === 0) {
    return { titles: [], hasStrongPersonMatch: false };
  }

  const hasStrongPersonMatch = candidates.some((c) => c.score >= 2);
  const creditsResults = await Promise.allSettled(
    candidates.map(({ person }) =>
      tmdbFetch<TmdbCombinedCreditsResponse>(
        `/person/${person.id}/combined_credits`,
        { language: "en-US" },
        3600,
      ),
    ),
  );

  const collected = new Map<string, { item: TmdbListItem; resolvedType: MediaType; rankScore: number }>();

  creditsResults.forEach((result, index) => {
    const { person } = candidates[index]!;
    if (result.status !== "fulfilled") {
      for (const kf of person.known_for ?? []) {
        const mediaType = kf.media_type;
        if (mediaType !== "movie" && mediaType !== "tv") continue;
        if (type !== "all" && mediaType !== type) continue;
        const key = `${mediaType}-${kf.id}`;
        if (!collected.has(key)) {
          collected.set(key, {
            item: kf,
            resolvedType: mediaType,
            rankScore: (kf.vote_count ?? 0) + (kf.popularity ?? 0) * 10,
          });
        }
      }
      return;
    }

    const castCredits = result.value.cast ?? [];
    const crewCredits = (result.value.crew ?? []).filter((entry) => {
      const job = (entry.job ?? "").toLowerCase();
      const dept = (entry.department ?? "").toLowerCase();
      return (
        job === "director" ||
        job === "creator" ||
        job === "screenplay" ||
        job === "writer" ||
        job === "executive producer" ||
        dept === "directing"
      );
    });

    const merged = [...castCredits, ...crewCredits]
      .filter((entry) => {
        if (entry.media_type !== "movie" && entry.media_type !== "tv") {
          return false;
        }
        if (type !== "all" && entry.media_type !== type) return false;
        return true;
      })
      .sort((a, b) => {
        const scoreA = (a.vote_count ?? 0) + (a.popularity ?? 0) * 10;
        const scoreB = (b.vote_count ?? 0) + (b.popularity ?? 0) * 10;
        return scoreB - scoreA;
      })
      .slice(0, 24);

    for (const entry of merged) {
      const mediaType: MediaType = entry.media_type === "tv" ? "tv" : "movie";
      const key = `${mediaType}-${entry.id}`;
      const rankScore = (entry.vote_count ?? 0) + (entry.popularity ?? 0) * 10;
      const existing = collected.get(key);
      if (!existing || rankScore > existing.rankScore) {
        collected.set(key, { item: entry, resolvedType: mediaType, rankScore });
      }
    }
  });

  const titles = [...collected.values()]
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 24)
    .map(({ item, resolvedType }) => mapListItemFallback(item, resolvedType));

  return { titles, hasStrongPersonMatch };
}

/**
 * Searches TMDB for movies and/or TV shows matching the query (including
 * actors, cast, and directors) with pagination.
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

  const [titleSearchResult, personSearchResult] = await Promise.allSettled([
    tmdbFetch<{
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
    ),
    safePage === 1
      ? fetchPersonCreditsTitles(trimmed, type)
      : Promise.resolve({ titles: [], hasStrongPersonMatch: false }),
  ]);

  if (
    titleSearchResult.status === "rejected" &&
    personSearchResult.status === "rejected"
  ) {
    throw titleSearchResult.reason;
  }

  const titleData =
    titleSearchResult.status === "fulfilled" ? titleSearchResult.value : null;

  const items = (titleData?.results ?? []).filter((item) => {
    if (type === "all") {
      return item.media_type === "movie" || item.media_type === "tv";
    }
    return true;
  });

  const titleMatches = items.map((item) => {
    const resolvedType: MediaType =
      type === "all"
        ? item.media_type === "tv"
          ? "tv"
          : "movie"
        : type;
    return mapListItemFallback(item, resolvedType);
  });

  const personTitles =
    personSearchResult.status === "fulfilled"
      ? personSearchResult.value.titles
      : [];
  const hasStrongPersonMatch =
    personSearchResult.status === "fulfilled"
      ? personSearchResult.value.hasStrongPersonMatch
      : false;

  const lowerQuery = trimmed.toLowerCase();
  const hasExactTitleMatch = titleMatches.some(
    (t) => t.name.toLowerCase() === lowerQuery,
  );

  const ordered =
    hasStrongPersonMatch && !hasExactTitleMatch
      ? [...personTitles, ...titleMatches]
      : [...titleMatches, ...personTitles];

  const seen = new Set<string>();
  const baseTitles: Title[] = [];
  for (const title of ordered) {
    if (seen.has(title.id)) continue;
    seen.add(title.id);
    baseTitles.push(title);
  }

  const enrichedHead = await enrichTitlesWithCardDetails(baseTitles.slice(0, 20), 20);
  const titles = [...enrichedHead, ...baseTitles.slice(20)];

  return {
    titles,
    page: titleData?.page ?? safePage,
    totalPages: Math.min(titleData?.total_pages ?? safePage, 500),
    totalResults: Math.max(titleData?.total_results ?? 0, titles.length),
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

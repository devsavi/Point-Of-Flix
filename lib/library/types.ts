export type MediaType = "movie" | "tv";

export type PosterPalette =
  | "noir"
  | "dusk"
  | "sea"
  | "amber"
  | "sage"
  | "cobalt"
  | "crimson"
  | "ochre"
  | "plum"
  | "clay"
  | "ice"
  | "ink";

export type PosterMotif =
  | "eclipse"
  | "horizon"
  | "prism"
  | "arch"
  | "stripes"
  | "orbit"
  | "sunburst";

export type ListColorKey =
  | "violet"
  | "rose"
  | "indigo"
  | "amber"
  | "emerald"
  | "slate"
  | "teal"
  | "sky"
  | "crimson"
  | "olive";

export interface PosterArt {
  palette: PosterPalette;
  motif: PosterMotif;
  eyebrow?: string;
}

export interface CastMember {
  id: string;
  name: string;
  character: string;
  profile_path?: string | null;
}

export interface Episode {
  id: string;
  season_number: number;
  episode_number: number;
  name: string;
  overview: string;
  runtime: number;
  air_date: string;
  still_path?: string | null;
}

export interface Season {
  season_number: number;
  name: string;
  episodes: Episode[];
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

/**
 * TMDB-aligned media shape so mock data can be swapped for TMDB API responses later.
 */
export interface Title {
  id: string;
  tmdb_id: number;
  type: MediaType;
  name: string;
  original_name?: string;
  tagline: string;
  overview: string;
  release_date: string;
  year: number;
  vote_average: number;
  rating: number;
  genres: string[];
  runtime: number; // movie runtime or average episode runtime for TV
  language: string;
  country: string;
  status: "Released" | "Returning Series" | "Ended" | "Mini-Series";
  director_or_creator: string;
  poster_path: string | null;
  backdrop_path: string | null;
  gallery_images?: string[];
  watch_providers?: WatchProvider[];
  watch_providers_link?: string | null;
  art: PosterArt;
  cast: CastMember[];
  seasons?: Season[];
  total_seasons?: number;
  trending_rank?: number;
}

export interface Watchlist {
  id: string;
  name: string;
  description: string;
  color: ListColorKey;
  emoji: string;
  created_at: string;
  updated_at: string;
}

export interface ListItem {
  id: string;
  list_id: string;
  title_id: string;
  position: number;
  added_at: string;
}

export interface Tracking {
  title_id: string;
  watched_episode_ids: string[]; // for movies, uses ["movie:<id>"]
  favorite: boolean;
  status: "planned" | "watching" | "completed" | "paused";
  user_rating?: number;
  updated_at: string;
}

export interface WatchEvent {
  id: string;
  title_id: string;
  episode_id?: string;
  minutes: number;
  watched_at: string; // ISO timestamp
}

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat

export interface Plan {
  id: string;
  target_type: "list" | "title";
  target_id: string;
  label: string;
  start_date: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  watch_days: WeekdayIndex[];
  created_at: string;
}

export interface Note {
  id: string;
  title_id: string;
  body: string;
  spoiler: boolean;
  created_at: string;
  episode_ref?: string;
}

export type MilestoneTier = "bronze" | "silver" | "gold";
export type MilestoneKind = "badge" | "trophy" | "bonus";
export type MilestoneCategory =
  | "watching"
  | "curation"
  | "planning"
  | "discovery"
  | "trophies"
  | "bonus";
export type MilestoneAssetGroup = "badges" | "trophies" | "bonus";

export interface MilestoneTierSpec {
  tier: MilestoneTier;
  level: 1 | 2 | 3;
  target: number;
  label: string;
}

export interface MilestoneProgress {
  id: string;
  slug: string;
  assetGroup: MilestoneAssetGroup;
  name: string;
  description: string;
  kind: MilestoneKind;
  category: MilestoneCategory;
  unit: string;
  current: number;
  tiers: [MilestoneTierSpec, MilestoneTierSpec, MilestoneTierSpec];
  earnedTier: MilestoneTier | null;
  earnedLevel: 0 | 1 | 2 | 3;
  nextTier: MilestoneTierSpec | null;
  progressToNext: number;
  maxed: boolean;
  detailHint?: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  icon: "film" | "tv" | "flame" | "clock" | "layers" | "sparkles" | "award" | "calendar";
  target: number;
  current: number;
  unit: string;
  earned_at?: string;
}

export interface LibrarySnapshot {
  version: number;
  exported_at: string;
  titles: Title[];
  watchlists: Watchlist[];
  list_items: ListItem[];
  tracking: Tracking[];
  watch_events: WatchEvent[];
  plans: Plan[];
  notes: Note[];
  milestones: Milestone[];
}

export interface CreateWatchlistInput {
  name: string;
  description: string;
  color: ListColorKey;
  emoji: string;
}

export interface UpdateWatchlistInput {
  name?: string;
  description?: string;
  color?: ListColorKey;
  emoji?: string;
}

export interface CreatePlanInput {
  target_type: "list" | "title";
  target_id: string;
  label: string;
  start_date: string;
  deadline: string;
  watch_days: WeekdayIndex[];
}

export interface CreateNoteInput {
  title_id: string;
  body: string;
  spoiler: boolean;
  episode_ref?: string;
}

export interface LibraryCounts {
  titles: number;
  watchlists: number;
  list_items: number;
  watch_events: number;
  plans: number;
  notes: number;
  favorites: number;
}

/**
 * Storage seam. Implemented first with in-memory mock data and designed so it
 * can later be swapped directly for a Dexie (IndexedDB) implementation.
 */
export interface LibraryRepo {
  hydrateFromCache?(): Promise<LibrarySnapshot | null>;
  getSnapshot(): Promise<LibrarySnapshot>;
  getTitles(): Promise<Title[]>;
  getTitleById(id: string): Promise<Title | null>;
  getWatchlists(): Promise<Watchlist[]>;
  getWatchlistById(id: string): Promise<Watchlist | null>;
  createWatchlist(input: CreateWatchlistInput): Promise<Watchlist>;
  updateWatchlist(id: string, input: UpdateWatchlistInput): Promise<Watchlist>;
  deleteWatchlist(id: string): Promise<void>;
  getListItems(listId?: string): Promise<ListItem[]>;
  setTitleInList(listId: string, titleId: string, included: boolean): Promise<void>;
  reorderListItems(listId: string, orderedTitleIds: string[]): Promise<void>;
  toggleFavorite(titleId: string): Promise<Tracking>;
  toggleEpisodeWatched(titleId: string, episodeId: string): Promise<Tracking>;
  markSeasonWatched(titleId: string, seasonNumber: number, watched: boolean): Promise<Tracking>;
  markMovieWatched(titleId: string, watched: boolean): Promise<Tracking>;
  createPlan(input: CreatePlanInput): Promise<Plan>;
  updatePlan(id: string, input: Partial<CreatePlanInput>): Promise<Plan>;
  deletePlan(id: string): Promise<void>;
  createNote(input: CreateNoteInput): Promise<Note>;
  deleteNote(id: string): Promise<void>;
  saveSharedListCopy(name: string, description: string, color: ListColorKey, emoji: string, titleIds: string[]): Promise<Watchlist>;
  upsertTitle(title: Title): Promise<Title>;
  upsertTitles(titles: Title[]): Promise<void>;
  replaceSnapshot(snapshot: LibrarySnapshot): Promise<LibrarySnapshot>;
  exportData(): Promise<string>;
  importData(json: string): Promise<LibrarySnapshot>;
  resetData(): Promise<LibrarySnapshot>;
  getCounts(): Promise<LibraryCounts>;
}

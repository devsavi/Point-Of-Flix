import { toIsoDate } from "@/lib/utils";
import type {
  LibrarySnapshot,
  MilestoneAssetGroup,
  MilestoneCategory,
  MilestoneKind,
  MilestoneProgress,
  MilestoneTier,
  MilestoneTierSpec,
  Title,
} from "@/lib/library/types";
import { getPlanMetrics, getTitleProgress } from "@/lib/library/selectors";

export interface MilestoneDefinition {
  id: string;
  slug: string;
  assetGroup: MilestoneAssetGroup;
  name: string;
  description: string;
  kind: MilestoneKind;
  category: MilestoneCategory;
  unit: string;
  targets: [number, number, number];
  evaluate: (ctx: MilestoneContext) => { value: number; detailHint?: string };
}

interface MilestoneContext {
  snapshot: LibrarySnapshot;
  totalHours: number;
  completedMovies: number;
  completedSeries: number;
  completedSeasons: number;
  watchedEpisodes: number;
  maxFilmsInDay: number;
  maxHoursInDay: number;
  bestStreakDays: number;
  watchlistCount: number;
  totalListItems: number;
  maxItemsInOneList: number;
  favoritesCount: number;
  plansCount: number;
  completedPlansCount: number;
  notesCount: number;
  spoilerNotesCount: number;
  uniqueGenresCount: number;
  uniqueGenresList: string[];
  topGenreName: string | null;
  topGenreCount: number;
  uniqueDecadesCount: number;
  uniqueDecadesList: string[];
  highRatedCompletedCount: number;
  documentariesCompletedCount: number;
  uniqueCountriesCount: number;
  uniqueCountriesList: string[];
  uniqueLanguagesCount: number;
  uniqueLanguagesList: string[];
  nonEnglishCompletedCount: number;
  topDirectorName: string | null;
  topDirectorCount: number;
  topActorName: string | null;
  topActorCount: number;
  nightOwlSessions: number;
  weekendHours: number;
}

const IGNORED_META_VALUES = new Set([
  "multiple",
  "international",
  "n/a",
  "na",
  "unknown",
  "none",
]);

function splitMulti(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[/,&]|•/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !IGNORED_META_VALUES.has(part.toLowerCase()));
}

function computeLongestStreak(daySet: Set<string>): number {
  if (daySet.size === 0) return 0;
  const sorted = [...daySet].sort((a, b) => a.localeCompare(b));
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`);
    const curr = new Date(`${sorted[i]}T00:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      run += 1;
      if (run > best) best = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return best;
}

function buildContext(snapshot: LibrarySnapshot): MilestoneContext {
  const titleMap = new Map<string, Title>(snapshot.titles.map((t) => [t.id, t]));

  let totalMinutes = 0;
  let weekendMinutes = 0;
  let nightOwlSessions = 0;
  const minutesByDay = new Map<string, number>();
  const filmsByDay = new Map<string, Set<string>>();
  const activeDaySet = new Set<string>();

  for (const ev of snapshot.watch_events) {
    totalMinutes += ev.minutes;
    const d = new Date(ev.watched_at);
    if (Number.isNaN(d.getTime())) continue;

    const dayKey = toIsoDate(d);
    activeDaySet.add(dayKey);
    minutesByDay.set(dayKey, (minutesByDay.get(dayKey) ?? 0) + ev.minutes);

    const hour = d.getHours();
    if (hour >= 22 || hour < 4) nightOwlSessions += 1;

    const weekday = d.getDay();
    if (weekday === 0 || weekday === 6) weekendMinutes += ev.minutes;

    const title = titleMap.get(ev.title_id);
    if (title?.type === "movie") {
      const set = filmsByDay.get(dayKey) ?? new Set<string>();
      set.add(title.id);
      filmsByDay.set(dayKey, set);
    }
  }

  let maxMinutesInDay = 0;
  for (const mins of minutesByDay.values()) {
    if (mins > maxMinutesInDay) maxMinutesInDay = mins;
  }

  let maxFilmsInDay = 0;
  for (const set of filmsByDay.values()) {
    if (set.size > maxFilmsInDay) maxFilmsInDay = set.size;
  }

  let completedMovies = 0;
  let completedSeries = 0;
  let completedSeasons = 0;
  let highRatedCompletedCount = 0;
  let documentariesCompletedCount = 0;
  let nonEnglishCompletedCount = 0;

  const genreSet = new Set<string>();
  const genreCompletedCounts = new Map<string, number>();
  const decadeSet = new Set<string>();
  const countrySet = new Set<string>();
  const languageSet = new Set<string>();
  const directorCounts = new Map<string, number>();
  const actorCounts = new Map<string, { name: string; count: number }>();

  for (const title of snapshot.titles) {
    const progress = getTitleProgress(snapshot, title);
    const hasWatchedAny = progress.watched > 0;
    const isCompleted = progress.total > 0 && progress.percent === 100;

    if (title.type === "tv" && title.seasons) {
      const tracking = snapshot.tracking.find((t) => t.title_id === title.id);
      const watchedSet = new Set(tracking?.watched_episode_ids ?? []);
      for (const season of title.seasons) {
        if (
          season.episodes.length > 0 &&
          season.episodes.every((ep) => watchedSet.has(ep.id))
        ) {
          completedSeasons += 1;
        }
      }
    }

    if (hasWatchedAny) {
      for (const g of title.genres) genreSet.add(g);
      if (title.year > 0) decadeSet.add(`${Math.floor(title.year / 10) * 10}s`);
      for (const c of splitMulti(title.country)) countrySet.add(c);
      for (const l of splitMulti(title.language)) languageSet.add(l);

      const director = title.director_or_creator?.trim();
      if (director && !IGNORED_META_VALUES.has(director.toLowerCase())) {
        directorCounts.set(director, (directorCounts.get(director) ?? 0) + 1);
      }
      for (const member of title.cast) {
        const entry = actorCounts.get(member.id) ?? { name: member.name, count: 0 };
        entry.count += 1;
        actorCounts.set(member.id, entry);
      }
    }

    if (isCompleted) {
      if (title.type === "movie") completedMovies += 1;
      if (title.type === "tv") completedSeries += 1;
      if (title.rating >= 8.0) highRatedCompletedCount += 1;
      if (title.genres.some((g) => g.toLowerCase() === "documentary")) {
        documentariesCompletedCount += 1;
      }
      for (const g of title.genres) {
        genreCompletedCounts.set(g, (genreCompletedCounts.get(g) ?? 0) + 1);
      }
      const langs = splitMulti(title.language);
      if (langs.length > 0 && !langs.every((l) => l.toLowerCase() === "english")) {
        nonEnglishCompletedCount += 1;
      }
    }
  }

  let topGenreName: string | null = null;
  let topGenreCount = 0;
  for (const [genre, count] of genreCompletedCounts.entries()) {
    if (count > topGenreCount) {
      topGenreName = genre;
      topGenreCount = count;
    }
  }

  let topDirectorName: string | null = null;
  let topDirectorCount = 0;
  for (const [director, count] of directorCounts.entries()) {
    if (count > topDirectorCount) {
      topDirectorName = director;
      topDirectorCount = count;
    }
  }

  let topActorName: string | null = null;
  let topActorCount = 0;
  for (const entry of actorCounts.values()) {
    if (entry.count > topActorCount) {
      topActorName = entry.name;
      topActorCount = entry.count;
    }
  }

  const watchedEpisodes = snapshot.tracking.reduce(
    (sum, tr) => sum + tr.watched_episode_ids.filter((id) => !id.startsWith("movie:")).length,
    0,
  );

  const itemsPerList = new Map<string, number>();
  for (const item of snapshot.list_items) {
    itemsPerList.set(item.list_id, (itemsPerList.get(item.list_id) ?? 0) + 1);
  }
  let maxItemsInOneList = 0;
  for (const count of itemsPerList.values()) {
    if (count > maxItemsInOneList) maxItemsInOneList = count;
  }

  const favoritesCount = snapshot.tracking.filter((t) => t.favorite).length;
  const completedPlansCount = snapshot.plans.filter(
    (p) => getPlanMetrics(snapshot, p).status === "complete",
  ).length;
  const spoilerNotesCount = snapshot.notes.filter((n) => n.spoiler).length;

  return {
    snapshot,
    totalHours: Math.floor(totalMinutes / 60),
    completedMovies,
    completedSeries,
    completedSeasons,
    watchedEpisodes,
    maxFilmsInDay,
    maxHoursInDay: Number((maxMinutesInDay / 60).toFixed(1)),
    bestStreakDays: computeLongestStreak(activeDaySet),
    watchlistCount: snapshot.watchlists.length,
    totalListItems: snapshot.list_items.length,
    maxItemsInOneList,
    favoritesCount,
    plansCount: snapshot.plans.length,
    completedPlansCount,
    notesCount: snapshot.notes.length,
    spoilerNotesCount,
    uniqueGenresCount: genreSet.size,
    uniqueGenresList: [...genreSet].sort((a, b) => a.localeCompare(b)),
    topGenreName,
    topGenreCount,
    uniqueDecadesCount: decadeSet.size,
    uniqueDecadesList: [...decadeSet].sort((a, b) => a.localeCompare(b)),
    highRatedCompletedCount,
    documentariesCompletedCount,
    uniqueCountriesCount: countrySet.size,
    uniqueCountriesList: [...countrySet].sort((a, b) => a.localeCompare(b)),
    uniqueLanguagesCount: languageSet.size,
    uniqueLanguagesList: [...languageSet].sort((a, b) => a.localeCompare(b)),
    nonEnglishCompletedCount,
    topDirectorName,
    topDirectorCount,
    topActorName,
    topActorCount,
    nightOwlSessions,
    weekendHours: Math.floor(weekendMinutes / 60),
  };
}

export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  // ── Category A: Watch Time & Volume (Badges) ─────────────────────────────
  {
    id: "m-screen-time",
    slug: "screen-time",
    assetGroup: "badges",
    name: "Screen Time",
    description: "Log total hours of watched films and episodes.",
    kind: "badge",
    category: "watching",
    unit: "hrs",
    targets: [10, 50, 150],
    evaluate: (c) => ({ value: c.totalHours }),
  },
  {
    id: "m-matinee-regular",
    slug: "matinee-regular",
    assetGroup: "badges",
    name: "Matinee Regular",
    description: "Finish feature films from opening to credits.",
    kind: "badge",
    category: "watching",
    unit: "films",
    targets: [5, 15, 40],
    evaluate: (c) => ({ value: c.completedMovies }),
  },
  {
    id: "m-season-closer",
    slug: "season-closer",
    assetGroup: "badges",
    name: "Season Closer",
    description: "Complete entire TV series runs.",
    kind: "badge",
    category: "watching",
    unit: "series",
    targets: [2, 6, 15],
    evaluate: (c) => ({ value: c.completedSeries }),
  },
  {
    id: "m-chapter-master",
    slug: "chapter-master",
    assetGroup: "badges",
    name: "Chapter Master",
    description: "Finish full individual TV seasons.",
    kind: "badge",
    category: "watching",
    unit: "seasons",
    targets: [5, 15, 35],
    evaluate: (c) => ({ value: c.completedSeasons }),
  },
  {
    id: "m-episode-runner",
    slug: "episode-runner",
    assetGroup: "badges",
    name: "Episode Runner",
    description: "Check off TV episodes across your library.",
    kind: "badge",
    category: "watching",
    unit: "eps",
    targets: [25, 100, 300],
    evaluate: (c) => ({ value: c.watchedEpisodes }),
  },
  {
    id: "m-double-feature",
    slug: "double-feature",
    assetGroup: "badges",
    name: "Double Feature",
    description: "Finish multiple films in a single day.",
    kind: "badge",
    category: "watching",
    unit: "films",
    targets: [2, 3, 5],
    evaluate: (c) => ({
      value: c.maxFilmsInDay,
      detailHint: c.maxFilmsInDay > 0 ? `Best single day: ${c.maxFilmsInDay} films` : undefined,
    }),
  },

  // ── Category B: Curation & Lists (Badges) ────────────────────────────────
  {
    id: "m-curator",
    slug: "curator",
    assetGroup: "badges",
    name: "Curator",
    description: "Build distinct themed watchlists.",
    kind: "badge",
    category: "curation",
    unit: "lists",
    targets: [5, 12, 20],
    evaluate: (c) => ({ value: c.watchlistCount }),
  },
  {
    id: "m-archivist",
    slug: "archivist",
    assetGroup: "badges",
    name: "Archivist",
    description: "Add titles across all your watchlists.",
    kind: "badge",
    category: "curation",
    unit: "items",
    targets: [15, 50, 120],
    evaluate: (c) => ({ value: c.totalListItems }),
  },
  {
    id: "m-shelf-builder",
    slug: "shelf-builder",
    assetGroup: "badges",
    name: "Shelf Builder",
    description: "Pack titles into a single flagship list.",
    kind: "badge",
    category: "curation",
    unit: "titles",
    targets: [8, 20, 40],
    evaluate: (c) => ({
      value: c.maxItemsInOneList,
      detailHint:
        c.maxItemsInOneList > 0
          ? `Largest list holds ${c.maxItemsInOneList} titles`
          : undefined,
    }),
  },
  {
    id: "m-vault-of-favorites",
    slug: "vault-of-favorites",
    assetGroup: "badges",
    name: "Vault of Favorites",
    description: "Heart the films and shows you love most.",
    kind: "badge",
    category: "curation",
    unit: "favs",
    targets: [5, 15, 35],
    evaluate: (c) => ({ value: c.favoritesCount }),
  },

  // ── Category C: Planning & Writing (Badges) ──────────────────────────────
  {
    id: "m-on-schedule",
    slug: "on-schedule",
    assetGroup: "badges",
    name: "On Schedule",
    description: "Create watch plans with target deadlines.",
    kind: "badge",
    category: "planning",
    unit: "plans",
    targets: [2, 6, 12],
    evaluate: (c) => ({ value: c.plansCount }),
  },
  {
    id: "m-deadline-keeper",
    slug: "deadline-keeper",
    assetGroup: "badges",
    name: "Deadline Keeper",
    description: "Finish watch plans to 100% completion.",
    kind: "badge",
    category: "planning",
    unit: "plans",
    targets: [1, 4, 10],
    evaluate: (c) => ({ value: c.completedPlansCount }),
  },
  {
    id: "m-sharp-pencil",
    slug: "sharp-pencil",
    assetGroup: "badges",
    name: "Sharp Pencil",
    description: "Write episode reflections and film notes.",
    kind: "badge",
    category: "planning",
    unit: "notes",
    targets: [5, 20, 50],
    evaluate: (c) => ({ value: c.notesCount }),
  },
  {
    id: "m-spoiler-guard",
    slug: "spoiler-guard",
    assetGroup: "badges",
    name: "Spoiler Guard",
    description: "Save deep-dive notes marked as spoilers.",
    kind: "badge",
    category: "planning",
    unit: "notes",
    targets: [3, 10, 25],
    evaluate: (c) => ({ value: c.spoilerNotesCount }),
  },

  // ── Category D: Taste & Discovery (Badges) ───────────────────────────────
  {
    id: "m-genre-explorer",
    slug: "genre-explorer",
    assetGroup: "badges",
    name: "Genre Explorer",
    description: "Watch titles across distinct genres.",
    kind: "badge",
    category: "discovery",
    unit: "genres",
    targets: [4, 8, 12],
    evaluate: (c) => ({
      value: c.uniqueGenresCount,
      detailHint:
        c.uniqueGenresList.length > 0
          ? c.uniqueGenresList.slice(0, 6).join(" · ")
          : undefined,
    }),
  },
  {
    id: "m-time-traveler",
    slug: "time-traveler",
    assetGroup: "badges",
    name: "Time Traveler",
    description: "Watch titles from different release decades.",
    kind: "badge",
    category: "discovery",
    unit: "decades",
    targets: [3, 5, 7],
    evaluate: (c) => ({
      value: c.uniqueDecadesCount,
      detailHint:
        c.uniqueDecadesList.length > 0 ? c.uniqueDecadesList.join(" · ") : undefined,
    }),
  },
  {
    id: "m-prestige-taste",
    slug: "prestige-taste",
    assetGroup: "badges",
    name: "Prestige Taste",
    description: "Complete titles rated 8.0 or higher.",
    kind: "badge",
    category: "discovery",
    unit: "titles",
    targets: [5, 15, 30],
    evaluate: (c) => ({ value: c.highRatedCompletedCount }),
  },
  {
    id: "m-truth-seeker",
    slug: "truth-seeker",
    assetGroup: "badges",
    name: "Truth Seeker",
    description: "Complete documentary films or series.",
    kind: "badge",
    category: "discovery",
    unit: "docs",
    targets: [2, 6, 12],
    evaluate: (c) => ({ value: c.documentariesCompletedCount }),
  },

  // ── Category E: Trophy Case (Trophies) ───────────────────────────────────
  {
    id: "t-steady-flame",
    slug: "steady-flame",
    assetGroup: "trophies",
    name: "Steady Flame",
    description: "Maintain a consecutive daily watch streak.",
    kind: "trophy",
    category: "trophies",
    unit: "days",
    targets: [5, 14, 30],
    evaluate: (c) => ({
      value: c.bestStreakDays,
      detailHint:
        c.bestStreakDays > 0 ? `Longest streak: ${c.bestStreakDays} days` : undefined,
    }),
  },
  {
    id: "t-passport-holder",
    slug: "passport-holder",
    assetGroup: "trophies",
    name: "Passport Holder",
    description: "Explore cinema across distinct countries.",
    kind: "trophy",
    category: "trophies",
    unit: "countries",
    targets: [4, 10, 20],
    evaluate: (c) => ({
      value: c.uniqueCountriesCount,
      detailHint:
        c.uniqueCountriesList.length > 0
          ? c.uniqueCountriesList.slice(0, 6).join(" · ")
          : undefined,
    }),
  },
  {
    id: "t-polyglot-viewer",
    slug: "polyglot-viewer",
    assetGroup: "trophies",
    name: "Polyglot Viewer",
    description: "Watch titles across different languages.",
    kind: "trophy",
    category: "trophies",
    unit: "langs",
    targets: [3, 6, 10],
    evaluate: (c) => ({
      value: c.uniqueLanguagesCount,
      detailHint:
        c.uniqueLanguagesList.length > 0
          ? c.uniqueLanguagesList.slice(0, 6).join(" · ")
          : undefined,
    }),
  },
  {
    id: "t-auteur-seeker",
    slug: "auteur-seeker",
    assetGroup: "trophies",
    name: "Auteur Seeker",
    description: "Watch multiple titles by the same director or creator.",
    kind: "trophy",
    category: "trophies",
    unit: "titles",
    targets: [2, 4, 7],
    evaluate: (c) => ({
      value: c.topDirectorCount,
      detailHint: c.topDirectorName
        ? `Most watched: ${c.topDirectorName} (${c.topDirectorCount})`
        : undefined,
    }),
  },
  {
    id: "t-fan-club",
    slug: "fan-club",
    assetGroup: "trophies",
    name: "Fan Club",
    description: "Follow a favorite actor across multiple titles.",
    kind: "trophy",
    category: "trophies",
    unit: "titles",
    targets: [3, 6, 10],
    evaluate: (c) => ({
      value: c.topActorCount,
      detailHint: c.topActorName
        ? `Top cast member: ${c.topActorName} (${c.topActorCount})`
        : undefined,
    }),
  },
  {
    id: "t-marathon-runner",
    slug: "marathon-runner",
    assetGroup: "trophies",
    name: "Marathon Runner",
    description: "Log peak watch time in a single calendar day.",
    kind: "trophy",
    category: "trophies",
    unit: "hrs",
    targets: [4, 8, 12],
    evaluate: (c) => ({
      value: c.maxHoursInDay,
      detailHint:
        c.maxHoursInDay > 0 ? `Peak single day: ${c.maxHoursInDay} hrs` : undefined,
    }),
  },

  // ── Category F: Bonus Habit Trophies ─────────────────────────────────────
  {
    id: "b-night-owl",
    slug: "night-owl",
    assetGroup: "bonus",
    name: "Night Owl",
    description: "Log watch sessions late at night (10 PM – 4 AM).",
    kind: "bonus",
    category: "bonus",
    unit: "sessions",
    targets: [5, 20, 50],
    evaluate: (c) => ({ value: c.nightOwlSessions }),
  },
  {
    id: "b-weekend-binger",
    slug: "weekend-binger",
    assetGroup: "bonus",
    name: "Weekend Binger",
    description: "Log hours watched on Saturdays and Sundays.",
    kind: "bonus",
    category: "bonus",
    unit: "hrs",
    targets: [10, 40, 100],
    evaluate: (c) => ({ value: c.weekendHours }),
  },
  {
    id: "b-genre-specialist",
    slug: "genre-specialist",
    assetGroup: "bonus",
    name: "Genre Specialist",
    description: "Complete titles within a single favorite genre.",
    kind: "bonus",
    category: "bonus",
    unit: "titles",
    targets: [5, 12, 25],
    evaluate: (c) => ({
      value: c.topGenreCount,
      detailHint: c.topGenreName
        ? `Top genre: ${c.topGenreName} (${c.topGenreCount})`
        : undefined,
    }),
  },
  {
    id: "b-subtitle-club",
    slug: "subtitle-club",
    assetGroup: "bonus",
    name: "Subtitle Club",
    description: "Complete non-English films or series.",
    kind: "bonus",
    category: "bonus",
    unit: "titles",
    targets: [3, 10, 25],
    evaluate: (c) => ({ value: c.nonEnglishCompletedCount }),
  },
];

const TIER_NAMES: [MilestoneTier, MilestoneTier, MilestoneTier] = [
  "bronze",
  "silver",
  "gold",
];
const ROMAN: [string, string, string] = ["I", "II", "III"];

export function getMilestoneProgressList(snapshot: LibrarySnapshot): MilestoneProgress[] {
  const ctx = buildContext(snapshot);

  return MILESTONE_DEFINITIONS.map((def) => {
    const { value, detailHint } = def.evaluate(ctx);

    const tiers = def.targets.map((target, idx) => ({
      tier: TIER_NAMES[idx]!,
      level: (idx + 1) as 1 | 2 | 3,
      target,
      label: `${def.name} ${ROMAN[idx]}`,
    })) as [MilestoneTierSpec, MilestoneTierSpec, MilestoneTierSpec];

    let earnedLevel: 0 | 1 | 2 | 3 = 0;
    if (value >= tiers[2].target) earnedLevel = 3;
    else if (value >= tiers[1].target) earnedLevel = 2;
    else if (value >= tiers[0].target) earnedLevel = 1;

    const earnedTier: MilestoneTier | null =
      earnedLevel === 0 ? null : TIER_NAMES[earnedLevel - 1]!;
    const maxed = earnedLevel === 3;
    const nextTier: MilestoneTierSpec | null =
      earnedLevel === 3 ? null : tiers[earnedLevel];

    const prevTarget = earnedLevel === 0 ? 0 : tiers[earnedLevel - 1]!.target;
    const progressToNext = nextTier
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((value - prevTarget) / Math.max(1, nextTier.target - prevTarget)) * 100),
          ),
        )
      : 100;

    return {
      id: def.id,
      slug: def.slug,
      assetGroup: def.assetGroup,
      name: def.name,
      description: def.description,
      kind: def.kind,
      category: def.category,
      unit: def.unit,
      current: value,
      tiers,
      earnedTier,
      earnedLevel,
      nextTier,
      progressToNext,
      maxed,
      detailHint,
    };
  });
}

export function getMilestoneSvgPaths(
  assetGroup: MilestoneAssetGroup,
  slug: string,
  state: MilestoneTier | "locked",
): { light: string; dark: string } {
  return {
    light: `/ms/light/${assetGroup}/${slug}/${state}.svg`,
    dark: `/ms/dark/${assetGroup}/${slug}/${state}.svg`,
  };
}

export function getMilestoneSummary(items: MilestoneProgress[]) {
  let unlockedTiers = 0;
  let bronzeCount = 0;
  let silverCount = 0;
  let goldCount = 0;
  const totalTiers = items.length * 3;

  for (const item of items) {
    unlockedTiers += item.earnedLevel;
    if (item.earnedLevel >= 1) bronzeCount += 1;
    if (item.earnedLevel >= 2) silverCount += 1;
    if (item.earnedLevel >= 3) goldCount += 1;
  }

  return {
    unlockedTiers,
    totalTiers,
    bronzeCount,
    silverCount,
    goldCount,
    percent: totalTiers === 0 ? 0 : Math.round((unlockedTiers / totalTiers) * 100),
  };
}

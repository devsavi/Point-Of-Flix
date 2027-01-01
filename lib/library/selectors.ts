import { daysBetween, toIsoDate } from "@/lib/utils";
import type {
  Episode,
  LibrarySnapshot,
  Milestone,
  Plan,
  Title,
  Tracking,
  Watchlist,
  WeekdayIndex,
} from "@/lib/library/types";

export interface TitleProgress {
  watched: number;
  total: number;
  percent: number;
  remainingMinutes: number;
  watchedMinutes: number;
  totalMinutes: number;
  nextEpisode: Episode | null;
}

export interface ListCoverage {
  titleCount: number;
  watchedUnits: number;
  totalUnits: number;
  percent: number;
  remainingMinutes: number;
  completedTitles: number;
}

export interface PlanMetrics {
  plan: Plan;
  remainingUnits: number;
  totalUnits: number;
  watchedUnits: number;
  percent: number;
  remainingWatchDays: number;
  unitsPerSession: number;
  paceLabel: string;
  status: "ahead" | "on-track" | "behind" | "complete";
  statusLabel: string;
  daysLeft: number;
  remainingMinutes: number;
}

export interface ActorStat {
  id: string;
  name: string;
  titlesWatched: number;
  minutesWatched: number;
  roles: string[];
}

export function getTitleTracking(snapshot: LibrarySnapshot, titleId: string): Tracking | undefined {
  return snapshot.tracking.find((t) => t.title_id === titleId);
}

export function getTitleProgress(snapshot: LibrarySnapshot, title: Title): TitleProgress {
  const tracking = getTitleTracking(snapshot, title.id);
  const watchedSet = new Set(tracking?.watched_episode_ids ?? []);

  if (title.type === "movie") {
    const done = watchedSet.has(`movie:${title.id}`);
    return {
      watched: done ? 1 : 0,
      total: 1,
      percent: done ? 100 : 0,
      remainingMinutes: done ? 0 : title.runtime,
      watchedMinutes: done ? title.runtime : 0,
      totalMinutes: title.runtime,
      nextEpisode: null,
    };
  }

  const allEpisodes = (title.seasons ?? []).flatMap((s) => s.episodes);
  const total = allEpisodes.length;
  let watched = 0;
  let watchedMinutes = 0;
  let totalMinutes = 0;
  let nextEpisode: Episode | null = null;

  for (const ep of allEpisodes) {
    totalMinutes += ep.runtime;
    if (watchedSet.has(ep.id)) {
      watched += 1;
      watchedMinutes += ep.runtime;
    } else if (!nextEpisode) {
      nextEpisode = ep;
    }
  }

  const percent = total === 0 ? 0 : Math.round((watched / total) * 100);
  return {
    watched,
    total,
    percent,
    remainingMinutes: Math.max(0, totalMinutes - watchedMinutes),
    watchedMinutes,
    totalMinutes,
    nextEpisode,
  };
}

export function getListTitles(snapshot: LibrarySnapshot, listId: string): Title[] {
  const titleMap = new Map(snapshot.titles.map((t) => [t.id, t]));
  return snapshot.list_items
    .filter((li) => li.list_id === listId)
    .sort((a, b) => a.position - b.position)
    .map((li) => titleMap.get(li.title_id))
    .filter((t): t is Title => Boolean(t));
}

export function getListCoverage(snapshot: LibrarySnapshot, listId: string): ListCoverage {
  const titles = getListTitles(snapshot, listId);
  return computeTitlesCoverage(snapshot, titles);
}

function computeTitlesCoverage(snapshot: LibrarySnapshot, titles: Title[]): ListCoverage {
  let watchedUnits = 0;
  let totalUnits = 0;
  let remainingMinutes = 0;
  let completedTitles = 0;

  for (const title of titles) {
    const progress = getTitleProgress(snapshot, title);
    watchedUnits += progress.watched;
    totalUnits += progress.total;
    remainingMinutes += progress.remainingMinutes;
    if (progress.percent === 100) completedTitles += 1;
  }

  return {
    titleCount: titles.length,
    watchedUnits,
    totalUnits,
    percent: totalUnits === 0 ? 0 : Math.round((watchedUnits / totalUnits) * 100),
    remainingMinutes,
    completedTitles,
  };
}

export function getFavoriteTitles(snapshot: LibrarySnapshot): Title[] {
  const titleMap = new Map(snapshot.titles.map((t) => [t.id, t]));
  return snapshot.tracking
    .filter((tr) => tr.favorite)
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""))
    .map((tr) => titleMap.get(tr.title_id))
    .filter((t): t is Title => Boolean(t));
}

export function getFavoritesCoverage(snapshot: LibrarySnapshot): ListCoverage {
  return computeTitlesCoverage(snapshot, getFavoriteTitles(snapshot));
}

export function getContinueWatching(snapshot: LibrarySnapshot): Array<{
  title: Title;
  progress: TitleProgress;
}> {
  return snapshot.titles
    .map((title) => ({ title, progress: getTitleProgress(snapshot, title) }))
    .filter((entry) => entry.progress.percent > 0 && entry.progress.percent < 100)
    .sort((a, b) => {
      const ta = getTitleTracking(snapshot, a.title.id)?.updated_at ?? "";
      const tb = getTitleTracking(snapshot, b.title.id)?.updated_at ?? "";
      return tb.localeCompare(ta);
    });
}

export function getLatestTitles(
  snapshot: LibrarySnapshot,
  limit = 6,
): Array<{
  title: Title;
  progress: TitleProgress;
}> {
  const trendingPool = snapshot.titles.filter(
    (t) => typeof t.trending_rank === "number",
  );
  const pool = trendingPool.length > 0 ? trendingPool : snapshot.titles;

  const byTrending = (a: Title, b: Title) =>
    (a.trending_rank ?? 999) - (b.trending_rank ?? 999) ||
    (b.release_date || "").localeCompare(a.release_date || "") ||
    b.year - a.year ||
    b.rating - a.rating;

  const movies = pool.filter((t) => t.type === "movie").sort(byTrending);
  const series = pool.filter((t) => t.type === "tv").sort(byTrending);

  const interleaved: Title[] = [];
  const maxLen = Math.max(movies.length, series.length);
  for (let i = 0; i < maxLen && interleaved.length < limit; i += 1) {
    if (movies[i]) interleaved.push(movies[i]!);
    if (series[i] && interleaved.length < limit) interleaved.push(series[i]!);
  }

  return interleaved.map((title) => ({
    title,
    progress: getTitleProgress(snapshot, title),
  }));
}

export function getTotalWatchedMinutes(snapshot: LibrarySnapshot): number {
  return snapshot.watch_events.reduce((sum, ev) => sum + ev.minutes, 0);
}

export function getWatchStreakDays(snapshot: LibrarySnapshot): number {
  const daySet = new Set(
    snapshot.watch_events.map((ev) => toIsoDate(new Date(ev.watched_at))),
  );
  let streak = 0;
  const cursor = new Date();
  while (true) {
    const key = toIsoDate(cursor);
    if (daySet.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (streak === 0) {
      // Allow checking yesterday if nothing logged yet today
      cursor.setDate(cursor.getDate() - 1);
      if (daySet.has(toIsoDate(cursor))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return streak;
}

export function getTonightsPick(snapshot: LibrarySnapshot): {
  title: Title;
  reason: string;
  progress: TitleProgress;
} | null {
  return getTonightsPicks(snapshot, 1)[0] ?? null;
}

export function getTonightsPicks(
  snapshot: LibrarySnapshot,
  limit = 5,
): Array<{
  title: Title;
  reason: string;
  progress: TitleProgress;
}> {
  const trendingPool = snapshot.titles.filter(
    (t) => typeof t.trending_rank === "number",
  );
  const pool = trendingPool.length > 0 ? trendingPool : snapshot.titles;

  const byLatest = (a: Title, b: Title) => {
    const dateDiff = (b.release_date || "").localeCompare(a.release_date || "");
    if (dateDiff !== 0) return dateDiff;
    return b.year - a.year;
  };
  const byRating = (a: Title, b: Title) =>
    b.rating - a.rating || byLatest(a, b);

  const recentSeries = pool
    .filter((t) => t.type === "tv")
    .sort(byLatest)
    .slice(0, Math.max(limit * 2, 10))
    .sort(byRating);

  const chosen: Title[] = recentSeries.slice(0, limit);

  if (chosen.length < limit) {
    const seen = new Set(chosen.map((t) => t.id));
    const fallback = pool
      .filter((t) => !seen.has(t.id))
      .sort(byLatest)
      .slice(0, Math.max(limit * 2, 10))
      .sort(byRating);
    for (const item of fallback) {
      if (chosen.length >= limit) break;
      chosen.push(item);
    }
  }

  return chosen.map((title) => ({
    title,
    reason:
      title.type === "tv"
        ? `High-rated recent series · ${title.rating.toFixed(1)}`
        : `High-rated recent film · ${title.rating.toFixed(1)}`,
    progress: getTitleProgress(snapshot, title),
  }));
}

function countWatchDaysInRange(
  startIso: string,
  endIso: string,
  watchDays: WeekdayIndex[],
): number {
  const allowed = new Set(watchDays);
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  let count = 0;
  const cursor = new Date(start);
  let safety = 0;
  while (cursor <= end && safety < 3660) {
    if (allowed.has(cursor.getDay() as WeekdayIndex)) count += 1;
    cursor.setDate(cursor.getDate() + 1);
    safety += 1;
  }
  return count;
}

export function getPlanMetrics(snapshot: LibrarySnapshot, plan: Plan): PlanMetrics {
  const todayIso = toIsoDate(new Date());
  const titles =
    plan.target_type === "title"
      ? snapshot.titles.filter((t) => t.id === plan.target_id)
      : getListTitles(snapshot, plan.target_id);

  let watchedUnits = 0;
  let totalUnits = 0;
  let remainingMinutes = 0;
  for (const title of titles) {
    const prog = getTitleProgress(snapshot, title);
    watchedUnits += prog.watched;
    totalUnits += prog.total;
    remainingMinutes += prog.remainingMinutes;
  }

  const remainingUnits = Math.max(0, totalUnits - watchedUnits);
  const percent = totalUnits === 0 ? 0 : Math.round((watchedUnits / totalUnits) * 100);
  const daysLeft = daysBetween(todayIso, plan.deadline);

  const totalWatchDays = Math.max(
    1,
    countWatchDaysInRange(plan.start_date, plan.deadline, plan.watch_days),
  );
  const elapsedWatchDays = countWatchDaysInRange(
    plan.start_date,
    todayIso < plan.deadline ? todayIso : plan.deadline,
    plan.watch_days,
  );
  const remainingWatchDays = Math.max(
    1,
    countWatchDaysInRange(todayIso, plan.deadline, plan.watch_days),
  );

  const unitsPerSession =
    remainingUnits === 0 ? 0 : Math.max(1, Math.ceil(remainingUnits / remainingWatchDays));
  const expectedPercent = Math.round((elapsedWatchDays / totalWatchDays) * 100);

  let status: PlanMetrics["status"];
  let statusLabel: string;
  if (totalUnits === 0) {
    status = "on-track";
    statusLabel = "No items yet";
  } else if (remainingUnits === 0) {
    status = "complete";
    statusLabel = "Completed";
  } else if (daysLeft < 0 || percent + 12 < expectedPercent) {
    status = "behind";
    statusLabel = daysLeft < 0 ? "Past deadline" : "Behind pace";
  } else if (percent >= expectedPercent + 8) {
    status = "ahead";
    statusLabel = "Ahead of pace";
  } else {
    status = "on-track";
    statusLabel = "On track";
  }

  const isMovieOnly = titles.length > 0 && titles.every((t) => t.type === "movie");
  const unitWord = isMovieOnly
    ? unitsPerSession === 1
      ? "film"
      : "films"
    : unitsPerSession === 1
      ? "episode"
      : "episodes";

  const paceLabel =
    totalUnits === 0
      ? "Add titles to start pacing"
      : remainingUnits === 0
        ? "All caught up"
        : plan.watch_days.length === 7
          ? `${unitsPerSession} ${unitWord} a day`
          : `${unitsPerSession} ${unitWord} per watch day`;

  return {
    plan,
    remainingUnits,
    totalUnits,
    watchedUnits,
    percent,
    remainingWatchDays,
    unitsPerSession,
    paceLabel,
    status,
    statusLabel,
    daysLeft,
    remainingMinutes,
  };
}

export function getNearestDeadline(snapshot: LibrarySnapshot): PlanMetrics | null {
  const active = snapshot.plans
    .map((plan) => getPlanMetrics(snapshot, plan))
    .filter((m) => m.status !== "complete")
    .sort((a, b) => a.plan.deadline.localeCompare(b.plan.deadline));
  return active[0] ?? null;
}

export function getHoursByMonth(snapshot: LibrarySnapshot): Array<{
  month: string;
  hours: number;
  minutes: number;
}> {
  const now = new Date();
  const buckets: Array<{ key: string; month: string; minutes: number }> = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("en-US", { month: "short" }).format(d);
    buckets.push({ key, month: label, minutes: 0 });
  }

  const map = new Map(buckets.map((b) => [b.key, b]));
  for (const ev of snapshot.watch_events) {
    const d = new Date(ev.watched_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = map.get(key);
    if (bucket) bucket.minutes += ev.minutes;
  }

  return buckets.map((b) => ({
    month: b.month,
    minutes: b.minutes,
    hours: Number((b.minutes / 60).toFixed(1)),
  }));
}

export function getGenreBreakdown(snapshot: LibrarySnapshot): Array<{
  genre: string;
  minutes: number;
  hours: number;
  percent: number;
}> {
  const titleMap = new Map(snapshot.titles.map((t) => [t.id, t]));
  const totals = new Map<string, number>();

  for (const ev of snapshot.watch_events) {
    const title = titleMap.get(ev.title_id);
    if (!title) continue;
    const share = ev.minutes / Math.max(1, title.genres.length);
    for (const genre of title.genres) {
      totals.set(genre, (totals.get(genre) ?? 0) + share);
    }
  }

  const sorted = [...totals.entries()]
    .map(([genre, minutes]) => ({ genre, minutes: Math.round(minutes) }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 6);

  const max = sorted[0]?.minutes ?? 1;
  return sorted.map((entry) => ({
    genre: entry.genre,
    minutes: entry.minutes,
    hours: Number((entry.minutes / 60).toFixed(1)),
    percent: Math.round((entry.minutes / max) * 100),
  }));
}

export function getTopActors(snapshot: LibrarySnapshot): ActorStat[] {
  const actorMap = new Map<string, ActorStat>();
  for (const title of snapshot.titles) {
    const prog = getTitleProgress(snapshot, title);
    if (prog.watched === 0) continue;
    for (const member of title.cast) {
      const current = actorMap.get(member.id) ?? {
        id: member.id,
        name: member.name,
        titlesWatched: 0,
        minutesWatched: 0,
        roles: [],
      };
      current.titlesWatched += 1;
      current.minutesWatched += prog.watchedMinutes;
      if (current.roles.length < 2) current.roles.push(title.name);
      actorMap.set(member.id, current);
    }
  }
  return [...actorMap.values()]
    .sort((a, b) => b.minutesWatched - a.minutesWatched || b.titlesWatched - a.titlesWatched)
    .slice(0, 9);
}

export function getComputedMilestones(snapshot: LibrarySnapshot): Milestone[] {
  const totalHours = Math.round(getTotalWatchedMinutes(snapshot) / 60);
  const streak = getWatchStreakDays(snapshot);
  const completedMovies = snapshot.titles.filter(
    (t) => t.type === "movie" && getTitleProgress(snapshot, t).percent === 100,
  ).length;
  const completedSeries = snapshot.titles.filter(
    (t) => t.type === "tv" && getTitleProgress(snapshot, t).percent === 100,
  ).length;

  return snapshot.milestones.map((m) => {
    let current = m.current;
    if (m.id === "m-first-list") current = snapshot.watchlists.length;
    if (m.id === "m-streak") current = Math.max(m.current, streak);
    if (m.id === "m-hours-30" || m.id === "m-century") current = totalHours;
    if (m.id === "m-planner") current = snapshot.plans.length;
    if (m.id === "m-films-10") current = completedMovies;
    if (m.id === "m-series-5") current = completedSeries;
    if (m.id === "m-critic") current = snapshot.notes.length;
    const earned = current >= m.target;
    return {
      ...m,
      current,
      earned_at: earned ? (m.earned_at ?? new Date().toISOString()) : undefined,
    };
  });
}

export function generatePlansIcs(snapshot: LibrarySnapshot, plans: Plan[], appName: string): string {
  const escapeIcs = (value: string) =>
    value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  const compactDate = (isoDate: string) => isoDate.replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${escapeIcs(appName)}//Watchlist Planner//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const plan of plans) {
    const metrics = getPlanMetrics(snapshot, plan);
    const start = new Date(`${plan.start_date}T00:00:00`);
    const end = new Date(`${plan.deadline}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      continue;
    }
    const allowed = new Set(plan.watch_days);
    const cursor = new Date(start);
    let added = 0;

    while (cursor <= end && added < 365) {
      if (allowed.has(cursor.getDay() as WeekdayIndex)) {
        const dStr = compactDate(toIsoDate(cursor));
        lines.push(
          "BEGIN:VEVENT",
          `UID:${plan.id}-${dStr}@pointofflix.local`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${dStr}`,
          `SUMMARY:${escapeIcs(`${plan.label} (${metrics.paceLabel})`)}`,
          `DESCRIPTION:${escapeIcs(`${metrics.watchedUnits}/${metrics.totalUnits} watched · ${metrics.statusLabel}`)}`,
          "END:VEVENT",
        );
        added += 1;
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    // Deadline marker
    const dlStr = compactDate(plan.deadline);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${plan.id}-deadline@pointofflix.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dlStr}`,
      `SUMMARY:${escapeIcs(`Deadline: ${plan.label}`)}`,
      `DESCRIPTION:${escapeIcs(`Target finish date in ${appName}`)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function getListTitlesContaining(snapshot: LibrarySnapshot, titleId: string): Watchlist[] {
  const listIds = new Set(
    snapshot.list_items.filter((li) => li.title_id === titleId).map((li) => li.list_id),
  );
  return snapshot.watchlists.filter((w) => listIds.has(w.id));
}

export function getAllGenres(snapshot: LibrarySnapshot): string[] {
  const set = new Set<string>();
  for (const title of snapshot.titles) {
    for (const genre of title.genres) set.add(genre);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

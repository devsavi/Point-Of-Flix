"use client";

import { useMemo, useState } from "react";
import { Share2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorState } from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import { Button } from "@/components/ui/button";
import { MilestonesSection } from "@/features/stats/MilestonesSection";
import { StatsShareDialog } from "@/features/stats/StatsShareDialog";
import { useLibrary } from "@/lib/library/LibraryContext";
import { getMilestoneProgressList } from "@/lib/library/milestones";
import {
  getGenreBreakdown,
  getHoursByMonth,
  getTitleProgress,
  getTopActors,
  getTotalWatchedMinutes,
  getWatchStreakDays,
} from "@/lib/library/selectors";
import { cn, formatHours, formatRuntime } from "@/lib/utils";

export function StatsView() {
  const { snapshot, loading, error, reload } = useLibrary();
  const [shareOpen, setShareOpen] = useState(false);

  const data = useMemo(() => {
    if (!snapshot) return null;
    const totalMinutes = getTotalWatchedMinutes(snapshot);
    const completedMovies = snapshot.titles.filter(
      (t) => t.type === "movie" && getTitleProgress(snapshot, t).percent === 100,
    ).length;
    const watchedEpisodes = snapshot.tracking.reduce(
      (sum, tr) =>
        sum + tr.watched_episode_ids.filter((id) => !id.startsWith("movie:")).length,
      0,
    );
    const streak = getWatchStreakDays(snapshot);
    return {
      totalMinutes,
      completedMovies,
      watchedEpisodes,
      streak,
      monthly: getHoursByMonth(snapshot),
      genres: getGenreBreakdown(snapshot),
      actors: getTopActors(snapshot),
      milestones: getMilestoneProgressList(snapshot),
    };
  }, [snapshot]);

  if (loading) return <SplashScreen />;
  if (error || !snapshot || !data) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not calculate stats."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  return (
    <div className="container-reel py-10 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="type-section text-text">Stats &amp; milestones</h1>
          <p className="mt-3 text-base text-muted">
            A calm look at how your watching adds up across months, genres, cast
            members, and earned badges.
          </p>
        </div>
        <Button type="button" onClick={() => setShareOpen(true)}>
          <Share2 size={16} aria-hidden="true" />
          Share progress
        </Button>
      </header>

      {/* Large numbers row */}
      <section
        className="mt-10 grid grid-cols-2 divide-y divide-line overflow-hidden rounded-[24px] border border-line bg-surface lg:grid-cols-4 lg:divide-x lg:divide-y-0"
        aria-label="Key watching totals"
      >
        {[
          { value: formatHours(data.totalMinutes), label: "Hours watched" },
          { value: String(data.completedMovies), label: "Films finished" },
          { value: String(data.watchedEpisodes), label: "Episodes logged" },
          { value: `${data.streak}d`, label: "Current streak" },
        ].map((stat, idx) => (
          <div
            key={stat.label}
            className={cn(
              "p-6 sm:p-8",
              idx % 2 === 1 && "border-l border-line lg:border-l-0",
            )}
          >
            <p className="font-display text-5xl tabular-nums text-text sm:text-6xl">
              {stat.value}
            </p>
            <p className="mt-2 type-small text-muted">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* Hours by month chart + Genre bars */}
      <section className="section-gap grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.95fr]">
        <div className="rounded-[24px] border border-line bg-surface p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl text-text">Hours by month</h2>
            <span className="type-small text-muted">Last 6 months</span>
          </div>

          <div className="mt-6 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.monthly}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--line)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 13 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 13 }}
                  unit="h"
                />
                <Tooltip
                  cursor={{ fill: "var(--bg)", opacity: 0.55 }}
                  contentStyle={{
                    backgroundColor: "var(--bg)",
                    borderColor: "var(--line)",
                    borderRadius: "14px",
                    color: "var(--text)",
                  }}
                  formatter={(value: number) => [`${value} hrs`, "Watched"]}
                />
                <Bar
                  dataKey="hours"
                  fill="var(--accent)"
                  radius={[10, 10, 4, 4]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Genre bars */}
        <div className="rounded-[24px] border border-line bg-surface p-6">
          <h2 className="font-display text-2xl text-text">Genre share</h2>
          <p className="mt-1 type-small text-muted">
            Weighted by logged watch time
          </p>

          {data.genres.length === 0 ? (
            <p className="mt-6 text-sm text-muted">
              Log a movie or episode to see your genre breakdown.
            </p>
          ) : (
            <ul className="mt-6 space-y-4">
              {data.genres.map((item) => (
                <li key={item.genre} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-text">{item.genre}</span>
                    <span className="type-small tabular-nums text-muted">
                      {item.hours}h
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Most watched actors: compact ranked list in a three-column row layout */}
      <section className="section-gap">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="type-section text-text">Most watched actors</h2>
          <span className="type-small text-muted">Ranked by minutes watched</span>
        </div>

        {data.actors.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            Watch titles to see your most watched cast members.
          </p>
        ) : (
          <ol className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.actors.map((actor, idx) => (
              <li
                key={actor.id}
                className="flex items-center gap-4 rounded-[18px] border border-line bg-surface px-4 py-3.5"
              >
                <span className="w-7 shrink-0 font-display text-xl tabular-nums text-muted">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-text">
                    {actor.name}
                  </p>
                  <p className="truncate type-small text-muted">
                    {actor.roles.join(" · ")}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold tabular-nums text-text">
                    {formatRuntime(actor.minutesWatched)}
                  </p>
                  <p className="type-small tabular-nums text-muted">
                    {actor.titlesWatched} {actor.titlesWatched === 1 ? "title" : "titles"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Tiered Badges & Trophies using public/ms SVG artwork */}
      <MilestonesSection milestones={data.milestones} />

      <StatsShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        stats={{
          totalMinutes: data.totalMinutes,
          completedMovies: data.completedMovies,
          watchedEpisodes: data.watchedEpisodes,
          streak: data.streak,
          genres: data.genres,
          milestones: data.milestones,
        }}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  PageSkeleton,
} from "@/components/shell/LibraryStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlanDialog } from "@/features/planner/PlanDialog";
import { APP_NAME, APP_SLUG } from "@/lib/brand";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  generatePlansIcs,
  getPlanMetrics,
  type PlanMetrics,
} from "@/lib/library/selectors";
import type { Plan, WeekdayIndex } from "@/lib/library/types";
import { cn, formatRuntime, formatShortDate, toIsoDate } from "@/lib/utils";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function CoverageRing({
  percent,
  size = 64,
}: {
  percent: number;
  size?: number;
}) {
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}% complete`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="absolute font-display text-base tabular-nums text-text">
        {clamped}%
      </span>
    </div>
  );
}

function StatusBadge({ status, label }: { status: PlanMetrics["status"]; label: string }) {
  if (status === "complete" || status === "ahead") {
    return <Badge variant="ahead">{label}</Badge>;
  }
  if (status === "behind") {
    return <Badge variant="behind">{label}</Badge>;
  }
  return <Badge variant="track">{label}</Badge>;
}

function startOfWeekMonday(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function PlannerView() {
  const { snapshot, loading, error, reload, deletePlan } = useLibrary();
  const [calendarMode, setCalendarMode] = useState<"month" | "week">("month");
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);

  const planMetrics = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.plans
      .map((plan) => getPlanMetrics(snapshot, plan))
      .sort((a, b) => a.plan.deadline.localeCompare(b.plan.deadline));
  }, [snapshot]);

  const calendarDays = useMemo(() => {
    if (calendarMode === "week") {
      const start = startOfWeekMonday(cursorDate);
      return Array.from({ length: 7 }).map((_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return { date: d, inMonth: true };
      });
    }

    const firstOfMonth = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      1,
    );
    const gridStart = startOfWeekMonday(firstOfMonth);
    return Array.from({ length: 35 }).map((_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return {
        date: d,
        inMonth: d.getMonth() === cursorDate.getMonth(),
      };
    });
  }, [calendarMode, cursorDate]);

  if (loading) return <PageSkeleton />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load your watch planner."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  const todayIso = toIsoDate(new Date());

  const shiftPeriod = (direction: -1 | 1) => {
    setCursorDate((prev) => {
      const next = new Date(prev);
      if (calendarMode === "week") next.setDate(prev.getDate() + direction * 7);
      else next.setMonth(prev.getMonth() + direction);
      return next;
    });
  };

  const periodTitle =
    calendarMode === "month"
      ? new Intl.DateTimeFormat("en-US", {
          month: "long",
          year: "numeric",
        }).format(cursorDate)
      : `Week of ${formatShortDate(toIsoDate(calendarDays[0]!.date))}`;

  const handleExportIcs = () => {
    if (snapshot.plans.length === 0) {
      toast.error("Create a plan first to export an .ics calendar.");
      return;
    }
    const ics = generatePlansIcs(snapshot, snapshot.plans, APP_NAME);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${APP_SLUG}-watch-plans.ics`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded .ics calendar file");
  };

  return (
    <div className="container-reel py-10 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="type-section text-text">Planner</h1>
          <p className="mt-3 text-base text-muted">
            Turn long lists into calm weekly watch sessions, check pace against
            deadlines, and export straight to your calendar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" onClick={handleExportIcs}>
            <Download size={16} aria-hidden="true" />
            Export .ics
          </Button>
          <Button
            type="button"
            onClick={() => {
              setEditingPlan(null);
              setDialogOpen(true);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            New plan
          </Button>
        </div>
      </header>

      {/* Plan cards */}
      <section className="mt-10" aria-label="Active watch plans">
        <h2 className="font-display text-2xl text-text">Active plans</h2>

        {planMetrics.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="No plans scheduled"
              description="Pick a list or series, set a deadline, and choose the evenings you usually watch."
              actionLabel="Create your first plan"
              onAction={() => {
                setEditingPlan(null);
                setDialogOpen(true);
              }}
            />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {planMetrics.map((m) => (
              <article
                key={m.plan.id}
                className="flex flex-col justify-between rounded-[24px] border border-line bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <StatusBadge status={m.status} label={m.statusLabel} />
                    <h3 className="mt-3 font-display text-2xl leading-tight text-text">
                      {m.plan.label}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium text-text">
                      {m.paceLabel}
                    </p>
                    <p className="mt-1 type-small text-muted">
                      Due {formatShortDate(m.plan.deadline)} (
                      {m.daysLeft < 0
                        ? `${Math.abs(m.daysLeft)}d overdue`
                        : m.daysLeft === 0
                          ? "today"
                          : `${m.daysLeft}d left`}
                      ) · {formatRuntime(m.remainingMinutes)} left
                    </p>
                  </div>
                  <CoverageRing percent={m.percent} />
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
                  <span className="type-small tabular-nums text-muted">
                    {m.watchedUnits}/{m.totalUnits} watched
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlan(m.plan);
                        setDialogOpen(true);
                      }}
                      aria-label={`Edit ${m.plan.label}`}
                      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void deletePlan(m.plan.id);
                        toast.success(`Removed “${m.plan.label}”`);
                      }}
                      aria-label={`Delete ${m.plan.label}`}
                      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:border-status-danger hover:text-status-danger"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Month & Week calendar */}
      <section className="section-gap" aria-label="Watch calendar">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl text-text sm:text-3xl">
            {periodTitle}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1">
              {(["month", "week"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={calendarMode === mode}
                  onClick={() => setCalendarMode(mode)}
                  className={cn(
                    "min-h-[40px] rounded-full px-4 text-sm font-medium capitalize transition-colors",
                    calendarMode === mode
                      ? "bg-solid text-on-solid"
                      : "text-muted hover:text-text",
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous period"
                className="grid h-11 w-11 place-items-center rounded-full border border-line bg-bg text-text hover:bg-surface"
              >
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(new Date())}
                className="h-11 rounded-full border border-line bg-bg px-4 text-sm font-medium text-text hover:bg-surface"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next period"
                className="grid h-11 w-11 place-items-center rounded-full border border-line bg-bg text-text hover:bg-surface"
              >
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-[24px] border border-line bg-surface p-3 sm:p-4">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-7 gap-2 pb-2">
              {WEEKDAY_LABELS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-1 type-small font-semibold text-muted"
                >
                  {day}
                </div>
              ))}
            </div>

            <div
              className={cn(
                "grid min-h-[552px] grid-cols-7 gap-2",
                calendarMode === "week" ? "grid-rows-1" : "grid-rows-5",
              )}
            >
              {calendarDays.map(({ date, inMonth }) => {
                const iso = toIsoDate(date);
                const weekday = date.getDay() as WeekdayIndex;
                const isToday = iso === todayIso;

                const matchingPlans = planMetrics.filter(
                  (m) =>
                    iso >= m.plan.start_date &&
                    iso <= m.plan.deadline &&
                    (m.plan.watch_days.includes(weekday) ||
                      iso === m.plan.deadline),
                );

                return (
                  <div
                    key={iso}
                    className={cn(
                      "flex min-h-[104px] flex-col rounded-[14px] border p-2 transition-colors",
                      isToday
                        ? "border-accent bg-bg"
                        : inMonth
                          ? "border-line bg-bg/70"
                          : "border-transparent bg-bg/30 opacity-60",
                      calendarMode === "week" && "min-h-[168px]",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "grid h-7 w-7 place-items-center rounded-full text-[13px] font-medium tabular-nums",
                          isToday
                            ? "bg-solid text-on-solid"
                            : "text-text",
                        )}
                      >
                        {date.getDate()}
                      </span>
                      {matchingPlans.some((m) => m.plan.deadline === iso) ? (
                        <span className="type-small font-semibold text-status-behind">
                          Due
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 space-y-1">
                      {matchingPlans.slice(0, calendarMode === "week" ? 4 : 2).map((m) => {
                        const isDeadline = m.plan.deadline === iso;
                        return (
                          <div
                            key={m.plan.id}
                            className={cn(
                              "truncate rounded-full px-2 py-0.5 text-[11px] font-medium",
                              isDeadline
                                ? "bg-status-behind-bg text-status-behind"
                                : m.status === "ahead"
                                  ? "bg-status-ahead-bg text-status-ahead"
                                  : "bg-tint text-text",
                            )}
                            title={`${m.plan.label} · ${m.paceLabel}`}
                          >
                            {isDeadline ? `Due: ${m.plan.label}` : m.plan.label}
                          </div>
                        );
                      })}
                      {matchingPlans.length > (calendarMode === "week" ? 4 : 2) ? (
                        <p className="px-1 text-[11px] text-muted">
                          +{matchingPlans.length - (calendarMode === "week" ? 4 : 2)} more
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <PlanDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingPlan={editingPlan}
      />
    </div>
  );
}

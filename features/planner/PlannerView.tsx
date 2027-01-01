"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { NoPlansIcon } from "@/components/empty-state-icons";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

function formatFullDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

function getPlansForDay(
  plans: PlanMetrics[],
  iso: string,
  weekday: WeekdayIndex,
): PlanMetrics[] {
  return plans.filter(
    (m) =>
      iso >= m.plan.start_date &&
      iso <= m.plan.deadline &&
      (m.plan.watch_days.includes(weekday) || iso === m.plan.deadline),
  );
}

export function PlannerView() {
  const { snapshot, loading, error, reload, deletePlan } = useLibrary();
  const todayIso = toIsoDate(new Date());

  const [calendarMode, setCalendarMode] = useState<"month" | "week">("month");
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);
  const [activePlanFilter, setActivePlanFilter] = useState<string | null>(null);
  const [hoveredPlanId, setHoveredPlanId] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [pendingDeletePlan, setPendingDeletePlan] = useState<Plan | null>(null);
  const [dialogStartDate, setDialogStartDate] = useState<string | undefined>(undefined);
  const [dialogWatchDays, setDialogWatchDays] = useState<WeekdayIndex[] | undefined>(undefined);

  const planMetrics = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.plans
      .map((plan) => getPlanMetrics(snapshot, plan))
      .sort((a, b) => a.plan.deadline.localeCompare(b.plan.deadline));
  }, [snapshot]);

  const visiblePlanMetrics = useMemo(() => {
    if (!activePlanFilter) return planMetrics;
    return planMetrics.filter((m) => m.plan.id === activePlanFilter);
  }, [planMetrics, activePlanFilter]);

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
    const lastOfMonth = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth() + 1,
      0,
    );
    const gridStart = startOfWeekMonday(firstOfMonth);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const totalCells = startOffset + lastOfMonth.getDate() > 35 ? 42 : 35;

    return Array.from({ length: totalCells }).map((_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return {
        date: d,
        inMonth: d.getMonth() === cursorDate.getMonth(),
      };
    });
  }, [calendarMode, cursorDate]);

  if (loading) return <SplashScreen />;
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

  const openCreateDialog = (startDate?: string) => {
    setEditingPlan(null);
    setDialogStartDate(startDate);
    if (startDate) {
      const d = new Date(`${startDate}T00:00:00`);
      setDialogWatchDays(
        Number.isNaN(d.getTime()) ? undefined : [d.getDay() as WeekdayIndex],
      );
    } else {
      setDialogWatchDays(undefined);
    }
    setDialogOpen(true);
  };

  const openEditDialog = (plan: Plan) => {
    setEditingPlan(plan);
    setDialogStartDate(undefined);
    setDialogWatchDays(undefined);
    setDialogOpen(true);
  };

  const shiftPeriod = (direction: -1 | 1) => {
    setCursorDate((prev) => {
      const next = new Date(prev);
      if (calendarMode === "week") next.setDate(prev.getDate() + direction * 7);
      else next.setMonth(prev.getMonth() + direction);
      return next;
    });
  };

  const jumpToToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDateIso(toIsoDate(now));
  };

  const periodTitle =
    calendarMode === "month"
      ? new Intl.DateTimeFormat("en-US", {
          month: "long",
          year: "numeric",
        }).format(cursorDate)
      : `Week of ${formatShortDate(toIsoDate(calendarDays[0]!.date))}`;

  const selectedDateObj = new Date(`${selectedDateIso}T00:00:00`);
  const selectedWeekday = (
    Number.isNaN(selectedDateObj.getTime()) ? new Date().getDay() : selectedDateObj.getDay()
  ) as WeekdayIndex;
  const selectedDayPlans = getPlansForDay(
    visiblePlanMetrics,
    selectedDateIso,
    selectedWeekday,
  );

  const getTargetHref = (plan: Plan): string | null => {
    if (plan.target_type === "list") return `/lists/${plan.target_id}`;
    const title = snapshot.titles.find((t) => t.id === plan.target_id);
    if (!title) return null;
    return title.type === "movie" ? `/movie/${title.id}` : `/tv/${title.id}`;
  };

  const getTargetName = (plan: Plan): string => {
    if (plan.target_type === "list") {
      return snapshot.watchlists.find((l) => l.id === plan.target_id)?.name ?? "Watchlist";
    }
    return snapshot.titles.find((t) => t.id === plan.target_id)?.name ?? "Title";
  };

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

  const monthRowCount = calendarDays.length > 35 ? "grid-rows-6" : "grid-rows-5";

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
          <Button type="button" onClick={() => openCreateDialog()}>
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
              icon={<NoPlansIcon className="text-text" />}
              title="No plans scheduled"
              description="Pick a list or series, set a deadline, and choose the evenings you usually watch."
              actionLabel="Create your first plan"
              onAction={() => openCreateDialog()}
            />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {planMetrics.map((m) => {
              const isFocused = activePlanFilter === m.plan.id;
              return (
                <article
                  key={m.plan.id}
                  onMouseEnter={() => setHoveredPlanId(m.plan.id)}
                  onMouseLeave={() => setHoveredPlanId(null)}
                  className={cn(
                    "flex flex-col justify-between rounded-[24px] border bg-surface p-5 transition-colors",
                    isFocused ? "border-accent bg-bg" : "border-line hover:border-muted/60",
                  )}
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
                        onClick={() => openEditDialog(m.plan)}
                        aria-label={`Edit ${m.plan.label}`}
                        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeletePlan(m.plan)}
                        aria-label={`Delete ${m.plan.label}`}
                        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:border-status-danger hover:text-status-danger"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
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
                className="grid h-11 w-11 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
              >
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={jumpToToday}
                className="h-11 rounded-full border border-line bg-bg px-4 text-sm font-medium text-text transition-colors hover:bg-surface"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next period"
                className="grid h-11 w-11 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
              >
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive plan filter bar */}
        {planMetrics.length > 0 ? (
          <div
            className="mt-4 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter calendar by plan"
          >
            <button
              type="button"
              aria-pressed={activePlanFilter === null}
              onClick={() => setActivePlanFilter(null)}
              className={cn(
                "min-h-[34px] rounded-full border px-3.5 text-xs font-medium transition-colors",
                activePlanFilter === null
                  ? "border-transparent bg-solid text-on-solid"
                  : "border-line bg-bg text-muted hover:border-muted hover:text-text",
              )}
            >
              All plans ({planMetrics.length})
            </button>
            {planMetrics.map((m) => {
              const active = activePlanFilter === m.plan.id;
              return (
                <button
                  key={m.plan.id}
                  type="button"
                  aria-pressed={active}
                  onMouseEnter={() => setHoveredPlanId(m.plan.id)}
                  onMouseLeave={() => setHoveredPlanId(null)}
                  onClick={() =>
                    setActivePlanFilter((prev) => (prev === m.plan.id ? null : m.plan.id))
                  }
                  className={cn(
                    "inline-flex min-h-[34px] max-w-[220px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors",
                    active
                      ? "border-transparent bg-accent text-on-accent"
                      : "border-line bg-bg text-text hover:border-accent/60",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      active
                        ? "bg-on-accent"
                        : m.daysLeft < 0 && m.status !== "complete"
                          ? "bg-status-danger"
                          : "bg-accent",
                    )}
                  />
                  <span className="truncate">{m.plan.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="mt-5 overflow-x-auto rounded-[24px] border border-line bg-surface p-3 sm:p-4">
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
                calendarMode === "week" ? "grid-rows-1" : monthRowCount,
              )}
            >
              {calendarDays.map(({ date, inMonth }) => {
                const iso = toIsoDate(date);
                const weekday = date.getDay() as WeekdayIndex;
                const isToday = iso === todayIso;
                const isSelected = iso === selectedDateIso;

                const matchingPlans = getPlansForDay(visiblePlanMetrics, iso, weekday);
                const hasDuePassed = matchingPlans.some(
                  (m) =>
                    m.plan.deadline === iso &&
                    iso < todayIso &&
                    m.status !== "complete",
                );
                const hasUpcomingDue = matchingPlans.some(
                  (m) => m.plan.deadline === iso && !hasDuePassed,
                );

                return (
                  <div
                    key={iso}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${formatFullDate(iso)}${matchingPlans.length > 0 ? `, ${matchingPlans.length} scheduled` : ""}`}
                    onClick={() => {
                      setSelectedDateIso(iso);
                      if (!inMonth) {
                        setCursorDate(new Date(date.getFullYear(), date.getMonth(), 1));
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedDateIso(iso);
                        if (!inMonth) {
                          setCursorDate(new Date(date.getFullYear(), date.getMonth(), 1));
                        }
                      }
                    }}
                    className={cn(
                      "group flex min-h-[104px] cursor-pointer flex-col rounded-[14px] border p-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      isSelected
                        ? "border-accent bg-bg ring-2 ring-accent/25"
                        : isToday
                          ? "border-accent/60 bg-bg"
                          : inMonth
                            ? "border-line bg-bg/70 hover:border-muted/60 hover:bg-bg"
                            : "border-transparent bg-bg/30 opacity-60 hover:border-line hover:opacity-90",
                      calendarMode === "week" && "min-h-[168px]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "grid h-7 w-7 place-items-center rounded-full text-[13px] font-medium tabular-nums",
                          isToday
                            ? "bg-solid text-on-solid"
                            : isSelected
                              ? "bg-accent text-on-accent"
                              : "text-text",
                        )}
                      >
                        {date.getDate()}
                      </span>

                      <div className="flex items-center gap-1">
                        {hasDuePassed ? (
                          <span className="text-[11px] font-semibold text-status-danger">
                            Past due
                          </span>
                        ) : hasUpcomingDue ? (
                          <span className="text-[11px] font-semibold text-status-due">
                            Due
                          </span>
                        ) : null}

                        <button
                          type="button"
                          aria-label={`Add plan starting ${formatShortDate(iso)}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedDateIso(iso);
                            openCreateDialog(iso);
                          }}
                          className="grid h-6 w-6 place-items-center rounded-full text-muted opacity-0 transition-opacity hover:bg-surface hover:text-text focus-visible:opacity-100 group-hover:opacity-100"
                        >
                          <Plus size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 space-y-1">
                      {matchingPlans.slice(0, calendarMode === "week" ? 4 : 2).map((m) => {
                        const isDeadline = m.plan.deadline === iso;
                        const isDuePassedChip =
                          isDeadline && iso < todayIso && m.status !== "complete";
                        const isHovered = hoveredPlanId === m.plan.id;

                        return (
                          <button
                            key={m.plan.id}
                            type="button"
                            onMouseEnter={() => setHoveredPlanId(m.plan.id)}
                            onMouseLeave={() => setHoveredPlanId(null)}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedDateIso(iso);
                              openEditDialog(m.plan);
                            }}
                            className={cn(
                              "block w-full truncate rounded-full px-2.5 py-0.5 text-left text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                              isDuePassedChip
                                ? "bg-status-danger-bg text-status-danger"
                                : isDeadline
                                  ? "bg-status-due-bg text-status-due"
                                  : "bg-accent text-on-accent",
                              isHovered && "ring-2 ring-text/30 brightness-95",
                              hoveredPlanId && !isHovered && "opacity-45",
                            )}
                            title={`${m.plan.label} · ${m.paceLabel} (click to edit)`}
                          >
                            {isDeadline ? `Due: ${m.plan.label}` : m.plan.label}
                          </button>
                        );
                      })}
                      {matchingPlans.length > (calendarMode === "week" ? 4 : 2) ? (
                        <p className="px-1 text-[11px] font-medium text-muted">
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

        {/* Selected day details panel */}
        <div className="mt-5 rounded-[24px] border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display text-xl text-text">
                {formatFullDate(selectedDateIso)}
              </h3>
              {selectedDateIso === todayIso ? (
                <Badge variant="default">Today</Badge>
              ) : null}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openCreateDialog(selectedDateIso)}
            >
              <CalendarPlus size={15} aria-hidden="true" />
              Plan on this day
            </Button>
          </div>

          {selectedDayPlans.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              Nothing scheduled on this day yet. Click{" "}
              <span className="font-medium text-text">Plan on this day</span> to
              start a watch plan here.
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {selectedDayPlans.map((m) => {
                const isDeadline = m.plan.deadline === selectedDateIso;
                const isDuePassedChip =
                  isDeadline && selectedDateIso < todayIso && m.status !== "complete";
                const targetHref = getTargetHref(m.plan);

                return (
                  <li
                    key={m.plan.id}
                    className="flex flex-col justify-between gap-3 rounded-[18px] border border-line bg-bg p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={isDuePassedChip ? "danger" : "accent"}
                            className={cn(
                              !isDuePassedChip &&
                                isDeadline &&
                                "border-transparent bg-status-due-bg text-status-due",
                            )}
                          >
                            {isDuePassedChip
                              ? "Due passed"
                              : isDeadline
                                ? "Deadline"
                                : "Watch session"}
                          </Badge>
                          <StatusBadge status={m.status} label={m.statusLabel} />
                        </div>
                        <p className="mt-2 truncate font-display text-lg text-text">
                          {m.plan.label}
                        </p>
                        <p className="mt-0.5 text-sm text-muted">
                          {getTargetName(m.plan)} · {m.paceLabel}
                        </p>
                      </div>
                      <span className="shrink-0 font-display text-lg tabular-nums text-text">
                        {m.percent}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          isDuePassedChip
                            ? "bg-status-danger"
                            : isDeadline
                              ? "bg-status-due"
                              : "bg-accent",
                        )}
                        style={{ width: `${Math.max(0, Math.min(100, m.percent))}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="type-small tabular-nums text-muted">
                        {m.watchedUnits}/{m.totalUnits} watched ·{" "}
                        {formatRuntime(m.remainingMinutes)} left
                      </span>
                      <div className="flex items-center gap-1.5">
                        {targetHref ? (
                          <Link
                            href={targetHref}
                            className="inline-flex h-9 items-center gap-1 rounded-full border border-line bg-bg px-3 text-xs font-medium text-text transition-colors hover:bg-surface"
                          >
                            Open
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openEditDialog(m.plan)}
                          aria-label={`Edit ${m.plan.label}`}
                          className="grid h-9 w-9 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <AlertDialog
        open={pendingDeletePlan !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeletePlan(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete “{pendingDeletePlan?.label}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the plan from your schedule and calendar. Your
              watched history, lists, and notes stay intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingDeletePlan) return;
                const removed = pendingDeletePlan;
                setPendingDeletePlan(null);
                if (activePlanFilter === removed.id) setActivePlanFilter(null);
                void deletePlan(removed.id);
                toast.success(`Removed “${removed.label}”`);
              }}
            >
              Delete plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PlanDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingPlan={editingPlan}
        defaultStartDate={dialogStartDate}
        defaultWatchDays={dialogWatchDays}
      />
    </div>
  );
}

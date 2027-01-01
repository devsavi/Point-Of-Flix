"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Search, Star, X } from "lucide-react";
import { toast } from "sonner";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLibrary } from "@/lib/library/LibraryContext";
import type { Plan, Title, WeekdayIndex } from "@/lib/library/types";
import { cn, toIsoDate } from "@/lib/utils";

const DAY_BUTTONS: readonly { day: WeekdayIndex; short: string; label: string }[] = [
  { day: 1, short: "Mon", label: "Monday" },
  { day: 2, short: "Tue", label: "Tuesday" },
  { day: 3, short: "Wed", label: "Wednesday" },
  { day: 4, short: "Thu", label: "Thursday" },
  { day: 5, short: "Fri", label: "Friday" },
  { day: 6, short: "Sat", label: "Saturday" },
  { day: 0, short: "Sun", label: "Sunday" },
];

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return toIsoDate(fallback);
  }
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function PlanDialog({
  open,
  onOpenChange,
  editingPlan,
  defaultTargetType = "list",
  defaultTargetId,
  defaultLabel = "",
  defaultStartDate,
  defaultWatchDays,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  editingPlan?: Plan | null;
  defaultTargetType?: "list" | "title";
  defaultTargetId?: string;
  defaultLabel?: string;
  defaultStartDate?: string;
  defaultWatchDays?: WeekdayIndex[];
}) {
  const { snapshot, createPlan, updatePlan, upsertTitle, upsertTitles } = useLibrary();

  const [label, setLabel] = useState("");
  const [targetType, setTargetType] = useState<"list" | "title">(defaultTargetType);
  const [targetId, setTargetId] = useState("");
  const [selectedTitleCache, setSelectedTitleCache] = useState<Title | null>(null);
  const [startDate, setStartDate] = useState(() => toIsoDate(new Date()));
  const [deadline, setDeadline] = useState(() => addDaysIso(toIsoDate(new Date()), 14));
  const [watchDays, setWatchDays] = useState<WeekdayIndex[]>(() => [
    new Date().getDay() as WeekdayIndex,
  ]);

  // Title search dropdown state (matches header SearchDialog behavior)
  const [titlePickerOpen, setTitlePickerOpen] = useState(false);
  const [titleQuery, setTitleQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<Title[]>([]);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const initializedForOpenRef = useRef(false);

  const trimmedQuery = titleQuery.trim();

  useEffect(() => {
    if (!open) {
      initializedForOpenRef.current = false;
      return;
    }
    if (!snapshot || initializedForOpenRef.current) return;
    initializedForOpenRef.current = true;

    setTitlePickerOpen(false);
    setTitleQuery("");
    setRemoteResults([]);
    setSearching(false);

    if (editingPlan) {
      setLabel(editingPlan.label);
      setTargetType(editingPlan.target_type);
      setTargetId(editingPlan.target_id);
      setSelectedTitleCache(
        editingPlan.target_type === "title"
          ? snapshot.titles.find((t) => t.id === editingPlan.target_id) ?? null
          : null,
      );
      setStartDate(editingPlan.start_date);
      setDeadline(editingPlan.deadline);
      setWatchDays(editingPlan.watch_days);
    } else {
      const nextType = defaultTargetType;
      const fallbackId =
        defaultTargetId ??
        (nextType === "list"
          ? snapshot.watchlists[0]?.id ?? ""
          : snapshot.titles[0]?.id ?? "");
      const initialStart = defaultStartDate ?? toIsoDate(new Date());
      const initialDays: WeekdayIndex[] =
        defaultWatchDays && defaultWatchDays.length > 0
          ? defaultWatchDays
          : [new Date().getDay() as WeekdayIndex];

      setTargetType(nextType);
      setTargetId(fallbackId);
      setSelectedTitleCache(
        nextType === "title"
          ? snapshot.titles.find((t) => t.id === fallbackId) ?? null
          : null,
      );
      setLabel(defaultLabel);
      setStartDate(initialStart);
      setDeadline(addDaysIso(initialStart, 14));
      setWatchDays(initialDays);
    }
  }, [
    open,
    editingPlan,
    defaultTargetType,
    defaultTargetId,
    defaultLabel,
    defaultStartDate,
    defaultWatchDays,
    snapshot,
  ]);

  useEffect(() => {
    if (!open || !titlePickerOpen) return;
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open, titlePickerOpen]);

  useEffect(() => {
    if (!open || !titlePickerOpen || targetType !== "title" || trimmedQuery.length < 2) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmedQuery)}&type=all`,
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { titles?: Title[] };
        if (cancelled || !Array.isArray(data.titles)) return;
        setRemoteResults(data.titles);
        await upsertTitles(data.titles);
      } catch {
        // Ignore live search errors and fall back to local catalog matches
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, titlePickerOpen, targetType, trimmedQuery, upsertTitles]);

  const trendingSearches = useMemo(() => {
    if (!snapshot) return [];
    const trending = snapshot.titles
      .filter((t) => typeof t.trending_rank === "number")
      .sort((a, b) => (a.trending_rank ?? 999) - (b.trending_rank ?? 999));
    return (trending.length > 0 ? trending : snapshot.titles).slice(0, 6);
  }, [snapshot]);

  const localResults = useMemo(() => {
    if (!snapshot || !trimmedQuery) return [];
    const q = trimmedQuery.toLowerCase();
    return snapshot.titles
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.director_or_creator.toLowerCase().includes(q) ||
          t.genres.some((g) => g.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [snapshot, trimmedQuery]);

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return trendingSearches;
    if (remoteResults.length === 0) return localResults;
    const seen = new Set(remoteResults.map((t) => t.id));
    return [
      ...remoteResults,
      ...localResults.filter((t) => !seen.has(t.id)),
    ].slice(0, 10);
  }, [trimmedQuery, trendingSearches, remoteResults, localResults]);

  if (!snapshot) return null;

  const selectedTitle =
    targetType === "title"
      ? snapshot.titles.find((t) => t.id === targetId) ?? selectedTitleCache
      : null;

  const toggleDay = (day: WeekdayIndex) => {
    setWatchDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day],
    );
  };

  const handleSelectTitle = (title: Title) => {
    const previousTargetName =
      snapshot.titles.find((t) => t.id === targetId)?.name ??
      selectedTitleCache?.name ??
      "";
    const trimmedLabel = label.trim();
    if (!trimmedLabel || (previousTargetName && trimmedLabel === previousTargetName)) {
      setLabel(title.name);
    }
    setTargetId(title.id);
    setSelectedTitleCache(title);
    setTitlePickerOpen(false);
    setTitleQuery("");
    setRemoteResults([]);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!targetId) return;

    if (
      targetType === "title" &&
      selectedTitle &&
      !snapshot.titles.some((t) => t.id === selectedTitle.id)
    ) {
      await upsertTitle(selectedTitle);
    }

    const finalLabel =
      label.trim() ||
      (targetType === "list"
        ? snapshot.watchlists.find((l) => l.id === targetId)?.name ?? "Watch plan"
        : selectedTitle?.name ??
          snapshot.titles.find((t) => t.id === targetId)?.name ??
          "Watch plan");

    if (deadline < startDate) {
      toast.error("Deadline must be on or after the start date.");
      return;
    }

    if (editingPlan) {
      await updatePlan(editingPlan.id, {
        label: finalLabel,
        target_type: targetType,
        target_id: targetId,
        start_date: startDate,
        deadline,
        watch_days: watchDays,
      });
      toast.success("Plan updated");
    } else {
      await createPlan({
        label: finalLabel,
        target_type: targetType,
        target_id: targetId,
        start_date: startDate,
        deadline,
        watch_days: watchDays,
      });
      toast.success("Plan created");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editingPlan ? "Edit watch plan" : "Set a deadline"}
          </DialogTitle>
          <DialogDescription>
            Choose a start date, deadline, and which days you usually watch.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="min-w-0 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-label">Plan name</Label>
            <Input
              id="plan-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="e.g. Finish Noir list by June"
            />
          </div>

          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="plan-type">Plan for</Label>
              <Select
                value={targetType}
                onValueChange={(value) => {
                  const next = value as "list" | "title";
                  setTargetType(next);
                  setTitlePickerOpen(false);
                  setTitleQuery("");
                  setRemoteResults([]);
                  if (next === "list") {
                    setTargetId(snapshot.watchlists[0]?.id ?? "");
                    setSelectedTitleCache(null);
                  } else {
                    const firstTitle = snapshot.titles[0] ?? null;
                    setTargetId(firstTitle?.id ?? "");
                    setSelectedTitleCache(firstTitle);
                  }
                }}
              >
                <SelectTrigger id="plan-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="list">Watchlist</SelectItem>
                  <SelectItem value="title">Single title</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="plan-target">Target</Label>
              {targetType === "list" ? (
                snapshot.watchlists.length === 0 ? (
                  <div className="flex min-h-[44px] items-center rounded-[14px] border border-line bg-surface/60 px-3.5 py-2">
                    <p className="type-small text-muted">
                      No lists yet.{" "}
                      <Link
                        href="/lists"
                        onClick={() => onOpenChange(false)}
                        className="font-medium text-text underline underline-offset-4 hover:text-accent"
                      >
                        Create one in Lists
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  <Select value={targetId} onValueChange={setTargetId}>
                    <SelectTrigger id="plan-target">
                      <SelectValue placeholder="Choose target" />
                    </SelectTrigger>
                    <SelectContent>
                      {snapshot.watchlists.map((list) => (
                        <SelectItem key={list.id} value={list.id}>
                          {list.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )
              ) : (
                <button
                  id="plan-target"
                  type="button"
                  aria-expanded={titlePickerOpen}
                  aria-haspopup="listbox"
                  onClick={() => setTitlePickerOpen((prev) => !prev)}
                  className={cn(
                    "flex h-11 w-full items-center justify-between gap-2 rounded-full border border-line bg-bg px-4 text-left text-sm text-text transition-colors hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    titlePickerOpen && "border-accent ring-1 ring-accent",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {selectedTitle ? (
                      <>
                        <PosterArtwork
                          title={selectedTitle}
                          size="w185"
                          className="h-6 w-4 shrink-0 rounded-[4px]"
                        />
                        <span className="truncate">{selectedTitle.name}</span>
                      </>
                    ) : (
                      <span className="text-muted">Search & choose title</span>
                    )}
                  </span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={cn(
                      "shrink-0 text-muted transition-transform",
                      titlePickerOpen && "rotate-180",
                    )}
                  />
                </button>
              )}
            </div>
          </div>

          {targetType === "title" && titlePickerOpen ? (
            <div className="min-w-0 space-y-2.5 overflow-hidden rounded-[18px] border border-line bg-surface/60 p-3">
              <div className="relative">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <Input
                  ref={searchInputRef}
                  value={titleQuery}
                  onChange={(event) => setTitleQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      setTitlePickerOpen(false);
                    }
                  }}
                  placeholder="Search titles, creators, genres..."
                  aria-label="Search target title"
                  className="h-10 bg-bg pl-10 pr-9"
                />
                {titleQuery ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setTitleQuery("")}
                    className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-text"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {trimmedQuery ? "Search results" : "Trending searches"}
                </p>
                {searching ? (
                  <p className="text-[11px] text-muted">Searching...</p>
                ) : null}
              </div>

              <div
                role="listbox"
                aria-label="Title search results"
                className="max-h-[240px] space-y-1 overflow-y-auto pr-1"
              >
                {searchResults.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">
                    {searching
                      ? `Searching for “${trimmedQuery}”...`
                      : `No titles match “${trimmedQuery}”.`}
                  </p>
                ) : (
                  searchResults.map((title) => {
                    const isSelected = title.id === targetId;
                    return (
                      <button
                        key={title.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectTitle(title)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-[14px] border p-2 text-left transition-colors",
                          isSelected
                            ? "border-accent bg-bg"
                            : "border-transparent hover:border-line hover:bg-bg",
                        )}
                      >
                        <PosterArtwork
                          title={title}
                          size="w185"
                          className="h-12 w-8 shrink-0 rounded-[6px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="whitespace-normal break-words text-sm font-semibold leading-snug text-text">
                            {title.name}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 type-small text-muted">
                            <span>{title.type === "movie" ? "Movie" : "Series"}</span>
                            <span aria-hidden="true">·</span>
                            <span>{title.year}</span>
                            <span aria-hidden="true">·</span>
                            <Star
                              size={11}
                              className="fill-star text-star"
                              aria-hidden="true"
                            />
                            <span>{title.rating.toFixed(1)}</span>
                          </p>
                        </div>
                        {isSelected ? (
                          <Check
                            size={16}
                            aria-hidden="true"
                            className="shrink-0 text-accent"
                          />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}

          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="plan-start">Start date</Label>
              <Input
                id="plan-start"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="plan-deadline">Deadline</Label>
              <Input
                id="plan-deadline"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                required
              />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-text">Watch days</legend>
            <div className="flex flex-wrap gap-2">
              {DAY_BUTTONS.map(({ day, short, label: full }) => {
                const selected = watchDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={full}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "min-h-[44px] min-w-[48px] rounded-full border px-3 text-sm font-medium transition-colors",
                      selected
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-surface text-text hover:border-muted",
                    )}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingPlan ? "Save changes" : "Save plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { PosterCard } from "@/components/signature/PosterCard";
import {
  EmptyState,
  ErrorState,
  PosterGridSkeleton,
} from "@/components/shell/LibraryStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AddToListPopover } from "@/features/discover/AddToListPopover";
import { useLibrary } from "@/lib/library/LibraryContext";
import {
  getAllGenres,
  getTitleProgress,
  getTitleTracking,
} from "@/lib/library/selectors";
import { pluralize } from "@/lib/utils";

interface FilterValues {
  type: "all" | "movie" | "tv";
  genre: string;
  year: string;
  minRating: string;
  maxRuntime: string;
}

const DEFAULT_FILTERS: FilterValues = {
  type: "all",
  genre: "all",
  year: "all",
  minRating: "0",
  maxRuntime: "999",
};

function FilterControls({
  filters,
  genres,
  years,
  onChange,
  onReset,
}: {
  filters: FilterValues;
  genres: string[];
  years: number[];
  onChange: (patch: Partial<FilterValues>) => void;
  onReset: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
      <div className="space-y-1.5 lg:w-36">
        <Label htmlFor="filter-type">Type</Label>
        <Select
          value={filters.type}
          onValueChange={(value) =>
            onChange({ type: value as FilterValues["type"] })
          }
        >
          <SelectTrigger id="filter-type">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="movie">Movies</SelectItem>
            <SelectItem value="tv">Series</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5 lg:w-40">
        <Label htmlFor="filter-genre">Genre</Label>
        <Select
          value={filters.genre}
          onValueChange={(value) => onChange({ genre: value })}
        >
          <SelectTrigger id="filter-genre">
            <SelectValue placeholder="All genres" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All genres</SelectItem>
            {genres.map((genre) => (
              <SelectItem key={genre} value={genre}>
                {genre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5 lg:w-32">
        <Label htmlFor="filter-year">Year</Label>
        <Select
          value={filters.year}
          onValueChange={(value) => onChange({ year: value })}
        >
          <SelectTrigger id="filter-year">
            <SelectValue placeholder="Any year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any year</SelectItem>
            {years.map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5 lg:w-36">
        <Label htmlFor="filter-rating">Rating</Label>
        <Select
          value={filters.minRating}
          onValueChange={(value) => onChange({ minRating: value })}
        >
          <SelectTrigger id="filter-rating">
            <SelectValue placeholder="Any rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Any rating</SelectItem>
            <SelectItem value="7.5">7.5 and up</SelectItem>
            <SelectItem value="8">8.0 and up</SelectItem>
            <SelectItem value="8.5">8.5 and up</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5 lg:w-40">
        <Label htmlFor="filter-runtime">Runtime</Label>
        <Select
          value={filters.maxRuntime}
          onValueChange={(value) => onChange({ maxRuntime: value })}
        >
          <SelectTrigger id="filter-runtime">
            <SelectValue placeholder="Any length" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="999">Any length</SelectItem>
            <SelectItem value="45">Under 45m / ep</SelectItem>
            <SelectItem value="60">Under 60m / ep</SelectItem>
            <SelectItem value="110">Under 110m</SelectItem>
            <SelectItem value="130">Under 130m</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={onReset}
        className="w-full lg:w-auto"
      >
        <RotateCcw size={15} aria-hidden="true" />
        Reset
      </Button>
    </div>
  );
}

function DiscoverInner() {
  const params = useSearchParams();
  const initialQuery = params.get("q") ?? "";
  const { snapshot, loading, error, reload, toggleFavorite } = useLibrary();

  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const genres = useMemo(
    () => (snapshot ? getAllGenres(snapshot) : []),
    [snapshot],
  );
  const years = useMemo(() => {
    if (!snapshot) return [];
    return [...new Set(snapshot.titles.map((t) => t.year))].sort((a, b) => b - a);
  }, [snapshot]);

  const activeFilterCount = [
    filters.type !== "all",
    filters.genre !== "all",
    filters.year !== "all",
    filters.minRating !== "0",
    filters.maxRuntime !== "999",
  ].filter(Boolean).length;

  const filtered = useMemo(() => {
    if (!snapshot) return [];
    const q = query.trim().toLowerCase();
    const minRating = Number(filters.minRating);
    const maxRuntime = Number(filters.maxRuntime);

    return snapshot.titles.filter((title) => {
      if (filters.type !== "all" && title.type !== filters.type) return false;
      if (filters.genre !== "all" && !title.genres.includes(filters.genre)) {
        return false;
      }
      if (filters.year !== "all" && title.year !== Number(filters.year)) {
        return false;
      }
      if (title.rating < minRating) return false;
      if (title.runtime > maxRuntime) return false;
      if (!q) return true;
      return (
        title.name.toLowerCase().includes(q) ||
        title.director_or_creator.toLowerCase().includes(q) ||
        title.genres.some((g) => g.toLowerCase().includes(q)) ||
        title.cast.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [snapshot, query, filters]);

  const updateFilters = (patch: Partial<FilterValues>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const resetAll = () => {
    setQuery("");
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="container-reel py-10 md:py-14">
      <header className="max-w-2xl">
        <h1 className="type-section text-text">Discover</h1>
        <p className="mt-3 text-base text-muted">
          Search films and series by title, creator, cast, or mood and save
          picks straight into any watchlist.
        </p>
      </header>

      {/* Large pill search */}
      <div className="mt-8 flex items-center gap-3">
        <div className="relative flex-1">
          <Search
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search movies, series, directors, cast..."
            aria-label="Search catalog"
            className="h-14 pl-13 pr-12 text-base"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-bg hover:text-text"
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Mobile bottom sheet trigger */}
        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-14 shrink-0 px-4 md:hidden"
            >
              <SlidersHorizontal size={17} aria-hidden="true" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Filter titles</SheetTitle>
              <SheetDescription>
                Narrow results by type, genre, year, rating, or runtime.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-2">
              <FilterControls
                filters={filters}
                genres={genres}
                years={years}
                onChange={updateFilters}
                onReset={() => setFilters(DEFAULT_FILTERS)}
              />
            </div>
            <Button
              type="button"
              onClick={() => setMobileSheetOpen(false)}
              className="mt-4 w-full"
            >
              Show {pluralize(filtered.length, "result")}
            </Button>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop filter row */}
      <div className="mt-5 hidden rounded-[24px] border border-line bg-surface/60 p-4 md:block">
        <FilterControls
          filters={filters}
          genres={genres}
          years={years}
          onChange={updateFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />
      </div>

      {/* Results count */}
      {!loading && !error && snapshot ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
          <p className="type-small text-muted tabular-nums">
            Showing {pluralize(filtered.length, "title")} of{" "}
            {snapshot.titles.length}
          </p>
          {activeFilterCount > 0 || query ? (
            <button
              type="button"
              onClick={resetAll}
              className="text-sm font-medium text-text underline-offset-4 hover:underline"
            >
              Clear all filters
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Grid / states */}
      <div className="mt-5">
        {loading ? (
          <PosterGridSkeleton count={8} />
        ) : error || !snapshot ? (
          <ErrorState
            message={error ?? "Could not load catalog."}
            onRetry={() => void reload()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matches found"
            description="Try removing a filter or searching for a different title, creator, or genre."
            actionLabel="Clear all filters"
            onAction={resetAll}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((title) => {
              const progress = getTitleProgress(snapshot, title);
              const tracking = getTitleTracking(snapshot, title.id);
              return (
                <PosterCard
                  key={title.id}
                  title={title}
                  progress={progress}
                  favorite={tracking?.favorite ?? false}
                  onFavorite={(t) => void toggleFavorite(t.id)}
                  badge={title.type === "movie" ? "Film" : "Series"}
                  customAction={
                    <AddToListPopover
                      titleId={title.id}
                      titleName={title.name}
                      fullWidth
                    />
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function DiscoverView() {
  return (
    <Suspense fallback={<div className="container-reel py-14"><PosterGridSkeleton count={8} /></div>}>
      <DiscoverInner />
    </Suspense>
  );
}

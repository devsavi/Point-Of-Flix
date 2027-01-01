"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { PosterCard } from "@/components/signature/PosterCard";
import { NoMatchFoundIcon } from "@/components/empty-state-icons";
import {
  EmptyState,
  ErrorState,
} from "@/components/shell/LibraryStates";
import { LoadingDots, LoadingState, SplashScreen } from "@/components/shell/SplashScreen";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import type { Title } from "@/lib/library/types";
import {
  getAllGenres,
  getTitleProgress,
  getTitleTracking,
} from "@/lib/library/selectors";
import { pluralize } from "@/lib/utils";

const PAGE_SIZE_OPTIONS = [12, 16, 24, 32] as const;

interface FilterValues {
  type: "all" | "movie" | "tv";
  genres: string[];
  year: string;
  minRating: string;
  maxRuntime: string;
  pageSize: number;
}

const DEFAULT_FILTERS: FilterValues = {
  type: "all",
  genres: [],
  year: "all",
  minRating: "0",
  maxRuntime: "999",
  pageSize: 12,
};

function FilterControls({
  filters,
  genres,
  years,
  showPageSize,
  onChange,
  onReset,
}: {
  filters: FilterValues;
  genres: string[];
  years: number[];
  showPageSize: boolean;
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

      <div className="space-y-1.5 lg:w-44">
        <Label htmlFor="filter-genre">Genres</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              id="filter-genre"
              type="button"
              variant="outline"
              className="w-full justify-between px-3 font-normal"
            >
              <span className="truncate">
                {filters.genres.length === 0
                  ? "All genres"
                  : filters.genres.length === 1
                    ? filters.genres[0]
                    : `${filters.genres.length} genres`}
              </span>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="shrink-0 opacity-60"
              />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-60 p-3">
            <div className="flex items-center justify-between gap-2 pb-2">
              <p className="text-sm font-semibold text-text">Genres</p>
              {filters.genres.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onChange({ genres: [] })}
                  className="text-xs font-medium text-muted hover:text-text hover:underline"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <div className="max-h-60 space-y-1 overflow-y-auto pr-1">
              {genres.length === 0 ? (
                <p className="py-2 text-xs text-muted">No genres available</p>
              ) : (
                genres.map((genre) => {
                  const checked = filters.genres.includes(genre);
                  const checkboxId = `filter-genre-${genre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                  return (
                    <label
                      key={genre}
                      htmlFor={checkboxId}
                      className="flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-sm text-text transition-colors hover:bg-bg"
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        onCheckedChange={(value) => {
                          const next =
                            value === true
                              ? Array.from(new Set([...filters.genres, genre]))
                              : filters.genres.filter((g) => g !== genre);
                          onChange({ genres: next });
                        }}
                      />
                      <span className="truncate">{genre}</span>
                    </label>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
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

      {showPageSize ? (
        <div className="space-y-1.5 lg:w-28">
          <Label htmlFor="filter-show">Show</Label>
          <Select
            value={String(filters.pageSize)}
            onValueChange={(value) => onChange({ pageSize: Number(value) })}
          >
            <SelectTrigger id="filter-show">
              <SelectValue placeholder="12" />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size} titles
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <Button
        type="button"
        variant="outline"
        onClick={onReset}
        className="w-full lg:ml-auto lg:w-auto"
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
  const {
    snapshot,
    loading,
    error,
    reload,
    toggleFavorite,
    upsertTitle,
    dataSource,
  } = useLibrary();

  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [searchingCatalog, setSearchingCatalog] = useState(false);
  const [searchResults, setSearchResults] = useState<Title[] | null>(null);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);

  const [browseExtras, setBrowseExtras] = useState<Title[]>([]);
  const [browsePage, setBrowsePage] = useState(1);
  const [browseTotalPages, setBrowseTotalPages] = useState(2);

  const [visibleCount, setVisibleCount] = useState(DEFAULT_FILTERS.pageSize);
  const [loadingMore, setLoadingMore] = useState(false);
  const autoFetchingRef = useRef(false);
  const prevTypeRef = useRef(filters.type);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length >= 2;

  useEffect(() => {
    if (prevTypeRef.current !== filters.type) {
      prevTypeRef.current = filters.type;
      setBrowseExtras([]);
      setBrowsePage(1);
      setBrowseTotalPages(2);
      autoFetchingRef.current = false;
    }
  }, [filters.type]);

  useEffect(() => {
    setVisibleCount(filters.pageSize);
  }, [
    filters.pageSize,
    filters.type,
    filters.genres,
    filters.year,
    filters.minRating,
    filters.maxRuntime,
    trimmedQuery,
  ]);

  useEffect(() => {
    if (trimmedQuery.length < 2) {
      setSearchResults(null);
      setSearchPage(1);
      setSearchTotalPages(1);
      setSearchingCatalog(false);
      return;
    }

    let cancelled = false;
    setSearchingCatalog(true);
    setSearchResults(null);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmedQuery)}&type=${filters.type}&page=1`,
        );
        if (!res.ok) {
          if (!cancelled) {
            setSearchResults(null);
            setSearchTotalPages(1);
          }
          return;
        }
        const data = (await res.json()) as {
          titles?: Title[];
          page?: number;
          totalPages?: number;
        };
        if (cancelled || !Array.isArray(data.titles)) return;
        setSearchResults(data.titles);
        setSearchPage(data.page ?? 1);
        setSearchTotalPages(data.totalPages ?? 1);
      } catch {
        // Ignore live search errors and fall back to local catalog filtering
        if (!cancelled) {
          setSearchResults(null);
          setSearchTotalPages(1);
        }
      } finally {
        if (!cancelled) setSearchingCatalog(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery, filters.type]);

  const baseBrowseTitles = useMemo(() => {
    if (!snapshot) return [];
    const catalogTitles =
      dataSource === "tmdb"
        ? snapshot.titles
            .filter((t) => typeof t.trending_rank === "number")
            .sort((a, b) => (a.trending_rank ?? 0) - (b.trending_rank ?? 0))
        : snapshot.titles;
    if (browseExtras.length === 0) return catalogTitles;
    const seen = new Set(catalogTitles.map((t) => t.id));
    const merged = [...catalogTitles];
    for (const item of browseExtras) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [snapshot, dataSource, browseExtras]);

  const typeMatchedBrowseCount = useMemo(() => {
    if (filters.type === "all") return baseBrowseTitles.length;
    return baseBrowseTitles.filter((t) => t.type === filters.type).length;
  }, [baseBrowseTitles, filters.type]);

  useEffect(() => {
    if (loading || isSearching || dataSource !== "tmdb") return;
    if (autoFetchingRef.current) return;
    if (browsePage >= browseTotalPages) return;
    if (typeMatchedBrowseCount >= filters.pageSize) return;

    let cancelled = false;
    const nextPage = browsePage + 1;
    autoFetchingRef.current = true;
    setLoadingMore(true);

    fetch(`/api/tmdb/discover?type=${filters.type}&page=${nextPage}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            titles?: Title[];
            page?: number;
            totalPages?: number;
          } | null,
        ) => {
          if (cancelled) return;
          if (!data || !Array.isArray(data.titles)) return;
          const incoming = data.titles;
          if (incoming.length === 0) {
            setBrowseTotalPages(data.page ?? nextPage);
            return;
          }
          setBrowseExtras((prev) => {
            const seen = new Set(prev.map((t) => t.id));
            return [...prev, ...incoming.filter((t) => !seen.has(t.id))];
          });
          setBrowsePage(data.page ?? nextPage);
          setBrowseTotalPages(data.totalPages ?? nextPage);
        },
      )
      .catch(() => {
        // Ignore auto-fill fetch errors
      })
      .finally(() => {
        if (!cancelled) {
          autoFetchingRef.current = false;
          setLoadingMore(false);
        }
      });

    return () => {
      cancelled = true;
      autoFetchingRef.current = false;
    };
  }, [
    loading,
    isSearching,
    dataSource,
    browsePage,
    browseTotalPages,
    typeMatchedBrowseCount,
    filters.pageSize,
    filters.type,
  ]);

  const sourcePool = useMemo(() => {
    if (isSearching && searchResults !== null) {
      return searchResults;
    }
    return baseBrowseTitles;
  }, [isSearching, searchResults, baseBrowseTitles]);

  const genres = useMemo(() => {
    if (!snapshot) return [];
    if (sourcePool === snapshot.titles) return getAllGenres(snapshot);
    return [...new Set(sourcePool.flatMap((t) => t.genres))].sort();
  }, [snapshot, sourcePool]);

  const years = useMemo(() => {
    if (sourcePool.length === 0) return [];
    return [...new Set(sourcePool.map((t) => t.year).filter((y) => y > 0))].sort(
      (a, b) => b - a,
    );
  }, [sourcePool]);

  const activeFilterCount = [
    filters.type !== "all",
    filters.genres.length > 0,
    filters.year !== "all",
    filters.minRating !== "0",
    filters.maxRuntime !== "999",
  ].filter(Boolean).length;

  const filtered = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    const minRating = Number(filters.minRating);
    const maxRuntime = Number(filters.maxRuntime);
    const useRemoteSearch = isSearching && searchResults !== null;

    return sourcePool.filter((title) => {
      if (filters.type !== "all" && title.type !== filters.type) return false;
      if (
        filters.genres.length > 0 &&
        !filters.genres.every((g) => title.genres.includes(g))
      ) {
        return false;
      }
      if (filters.year !== "all" && title.year !== Number(filters.year)) {
        return false;
      }
      if (title.rating < minRating) return false;
      if (title.runtime > maxRuntime) return false;
      if (!q || useRemoteSearch) return true;
      return (
        title.name.toLowerCase().includes(q) ||
        title.director_or_creator.toLowerCase().includes(q) ||
        title.genres.some((g) => g.toLowerCase().includes(q)) ||
        title.cast.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [sourcePool, trimmedQuery, isSearching, searchResults, filters]);

  const visibleTitles = useMemo(
    () => (isSearching ? filtered : filtered.slice(0, visibleCount)),
    [isSearching, filtered, visibleCount],
  );

  const hasMoreLocal = !isSearching && filtered.length > visibleCount;
  const hasMoreRemote =
    !isSearching && dataSource === "tmdb" && browsePage < browseTotalPages;
  const hasMoreSearch =
    isSearching && searchResults !== null && searchPage < searchTotalPages;
  const canLoadMore = isSearching
    ? hasMoreSearch
    : hasMoreLocal || hasMoreRemote;

  const handleLoadMore = useCallback(async () => {
    const nextVisible = visibleCount + filters.pageSize;
    if (!isSearching && (filtered.length >= nextVisible || !hasMoreRemote)) {
      setVisibleCount(nextVisible);
      return;
    }

    setLoadingMore(true);
    try {
      if (isSearching) {
        const nextPage = searchPage + 1;
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmedQuery)}&type=${filters.type}&page=${nextPage}`,
        );
        if (res.ok) {
          const data = (await res.json()) as {
            titles?: Title[];
            page?: number;
            totalPages?: number;
          };
          if (Array.isArray(data.titles)) {
            const incoming = data.titles;
            setSearchResults((prev) => {
              const current = prev ?? [];
              const seen = new Set(current.map((t) => t.id));
              return [
                ...current,
                ...incoming.filter((t) => !seen.has(t.id)),
              ];
            });
            setSearchPage(data.page ?? nextPage);
            setSearchTotalPages(data.totalPages ?? nextPage);
          }
        }
      } else {
        const nextPage = browsePage + 1;
        const res = await fetch(
          `/api/tmdb/discover?type=${filters.type}&page=${nextPage}`,
        );
        if (res.ok) {
          const data = (await res.json()) as {
            titles?: Title[];
            page?: number;
            totalPages?: number;
          };
          if (Array.isArray(data.titles)) {
            const incoming = data.titles;
            setBrowseExtras((prev) => {
              const seen = new Set(prev.map((t) => t.id));
              return [
                ...prev,
                ...incoming.filter((t) => !seen.has(t.id)),
              ];
            });
            setBrowsePage(data.page ?? nextPage);
            setBrowseTotalPages(data.totalPages ?? nextPage);
            if (incoming.length > 0) {
              setVisibleCount(nextVisible);
            }
          }
        }
      }
    } finally {
      setLoadingMore(false);
    }
  }, [
    visibleCount,
    filters.pageSize,
    filters.type,
    filtered.length,
    hasMoreRemote,
    isSearching,
    searchPage,
    browsePage,
    trimmedQuery,
  ]);

  const handleToggleFavorite = useCallback(
    async (title: Title) => {
      if (snapshot && !snapshot.titles.some((t) => t.id === title.id)) {
        await upsertTitle(title);
      }
      await toggleFavorite(title.id);
    },
    [snapshot, upsertTitle, toggleFavorite],
  );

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
                showPageSize={!isSearching}
                onChange={updateFilters}
                onReset={resetAll}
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
          showPageSize={!isSearching}
          onChange={updateFilters}
          onReset={resetAll}
        />
      </div>

      {/* Results count */}
      {!loading && !error && snapshot && (isSearching || activeFilterCount > 0 || query) ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
          {isSearching ? (
            <p className="type-small text-muted tabular-nums">
              {searchingCatalog
                ? "Searching catalog..."
                : filtered.length === 0
                  ? "Showing 0 titles"
                  : `Showing ${visibleTitles.length} of ${pluralize(filtered.length, "title")}`}
            </p>
          ) : (
            <span />
          )}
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
          <LoadingState label="Loading titles" />
        ) : error || !snapshot ? (
          <ErrorState
            message={error ?? "Could not load catalog."}
            onRetry={() => void reload()}
          />
        ) : isSearching && searchingCatalog ? (
          <LoadingState label="Searching catalog" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<NoMatchFoundIcon className="text-text" />}
            title="No matches found"
            description="Try removing a filter or searching for a different title, creator, or genre."
            actionLabel="Clear all filters"
            onAction={resetAll}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {visibleTitles.map((title) => {
                const progress = getTitleProgress(snapshot, title);
                const tracking = getTitleTracking(snapshot, title.id);
                return (
                  <PosterCard
                    key={title.id}
                    title={title}
                    progress={progress}
                    favorite={tracking?.favorite ?? false}
                    onFavorite={(t) => void handleToggleFavorite(t)}
                    badge={title.type === "movie" ? "Film" : "Series"}
                    showGenres
                    customAction={
                      <AddToListPopover
                        titleId={title.id}
                        titleName={title.name}
                        title={title}
                        fullWidth
                      />
                    }
                  />
                );
              })}
            </div>

            {canLoadMore ? (
              <div className="mt-10 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => void handleLoadMore()}
                  disabled={loadingMore}
                  className="min-w-[180px]"
                >
                  {loadingMore ? (
                    <LoadingDots label="Loading more titles" />
                  ) : (
                    "Load more"
                  )}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export function DiscoverView() {
  return (
    <Suspense fallback={<SplashScreen label="Loading Discover" />}>
      <DiscoverInner />
    </Suspense>
  );
}

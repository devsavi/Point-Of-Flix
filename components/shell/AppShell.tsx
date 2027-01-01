"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Compass,
  Home,
  Info,
  Layers,
  Menu,
  Search,
  Settings,
  Share2,
  Star,
} from "lucide-react";
import { InvertedFooter } from "@/components/signature/InvertedFooter";
import { LinkedPillNav } from "@/components/signature/LinkedPillNav";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { APP_NAME, NAV_ITEMS } from "@/lib/brand";
import { PosterArtwork } from "@/components/signature/PosterArtwork";
import { useLibrary } from "@/lib/library/LibraryContext";
import { getPlanMetrics, getWatchStreakDays } from "@/lib/library/selectors";
import type { Title } from "@/lib/library/types";
import { cn } from "@/lib/utils";

const MOBILE_ICONS: Record<string, typeof Home> = {
  "/": Home,
  "/discover": Compass,
  "/lists": Layers,
  "/planner": CalendarDays,
  "/stats": BarChart3,
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const { snapshot } = useLibrary();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<Title[]>([]);
  const [searching, setSearching] = useState(false);

  const trimmedQuery = query.trim();

  useEffect(() => {
    if (!open || trimmedQuery.length < 2) {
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
  }, [open, trimmedQuery]);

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

  const results = useMemo(() => {
    if (!trimmedQuery) return trendingSearches;
    if (remoteResults.length === 0) return localResults;
    const seen = new Set(remoteResults.map((t) => t.id));
    return [
      ...remoteResults,
      ...localResults.filter((t) => !seen.has(t.id)),
    ].slice(0, 10);
  }, [trimmedQuery, trendingSearches, remoteResults, localResults]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onOpenChange(false);
    router.push(
      trimmedQuery
        ? `/discover?q=${encodeURIComponent(trimmedQuery)}`
        : "/discover",
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl gap-3 p-4 sm:p-5">
        <DialogTitle className="sr-only">Search library</DialogTitle>
        <DialogDescription className="sr-only">
          Search movies, series, creators, or genres.
        </DialogDescription>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 pr-12">
          <div className="relative flex-1">
            <Search
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles, creators, genres..."
              aria-label="Search titles"
              className="pl-11"
            />
          </div>
          <button
            type="submit"
            className="h-11 shrink-0 whitespace-nowrap rounded-full bg-solid px-3.5 text-sm font-medium text-on-solid transition-opacity hover:opacity-90 sm:px-4"
          >
            See all
          </button>
        </form>

        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            {trimmedQuery ? "Search results" : "Trending searches"}
          </p>
          {searching ? (
            <p className="text-[11px] text-muted">Searching...</p>
          ) : null}
        </div>

        <div className="max-h-[55dvh] space-y-1.5 overflow-y-auto pr-1 sm:max-h-[320px]">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              {searching
                ? `Searching for “${trimmedQuery}”...`
                : `No titles match “${trimmedQuery}”.`}
            </p>
          ) : (
            results.map((title) => {
              const href =
                title.type === "movie"
                  ? `/movie/${title.id}`
                  : `/tv/${title.id}`;
              return (
                <Link
                  key={title.id}
                  href={href}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-3 rounded-[14px] border border-transparent p-2 transition-colors hover:border-line hover:bg-surface"
                >
                  <PosterArtwork
                    title={title}
                    size="w185"
                    className="h-14 w-10 shrink-0 rounded-[8px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-text">
                      {title.name}
                    </p>
                    <p className="flex items-center gap-1.5 type-small text-muted">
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
                </Link>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { snapshot } = useLibrary();

  const libraryStats = useMemo(() => {
    if (!snapshot) return null;
    const activePlans = snapshot.plans.filter(
      (plan) => getPlanMetrics(snapshot, plan).status !== "complete",
    ).length;
    const streakDays = getWatchStreakDays(snapshot);
    return {
      lists: snapshot.watchlists.length,
      plans: activePlans,
      streak: streakDays,
    };
  }, [snapshot]);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-solid focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-on-solid"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/92 backdrop-blur-md">
        <div className="container-reel flex h-[76px] items-center justify-between gap-3">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap font-display text-2xl tracking-tight text-text focus-visible:rounded-full"
          >
            <span className="inline-flex items-baseline">
              <span>{APP_NAME}</span>
              <span
                aria-hidden="true"
                className="ml-[0.08em] inline-block h-[0.28em] w-[0.28em] rounded-full bg-text"
              />
            </span>
          </Link>

          <LinkedPillNav className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search titles"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
            >
              <Search size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>

            <ThemeToggle className="hidden md:grid" />

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
                >
                  <Menu size={18} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>{APP_NAME}</SheetTitle>
                  <SheetDescription>
                    Shortcuts, sharing tools, and preferences.
                  </SheetDescription>
                </SheetHeader>

                <div className="mt-4 space-y-1">
                  <p className="px-3 pb-2 type-small font-semibold text-muted">
                    Navigate
                  </p>
                  {NAV_ITEMS.map((item) => {
                    const Icon = MOBILE_ICONS[item.href] ?? Home;
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex min-h-[44px] items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors",
                          active
                            ? "bg-solid text-on-solid"
                            : "text-text hover:bg-surface",
                        )}
                      >
                        <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-line pt-4 space-y-1">
                  <p className="px-3 pb-2 type-small font-semibold text-muted">
                    More tools
                  </p>
                  {[
                    { label: "Share a list", href: "/share", icon: Share2 },
                    { label: "Settings & data", href: "/settings", icon: Settings },
                    { label: "About & contact", href: "/about", icon: Info },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex min-h-[44px] items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors",
                          active
                            ? "bg-solid text-on-solid"
                            : "text-text hover:bg-surface",
                        )}
                      >
                        <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  <div className="flex items-center justify-between px-3">
                    <p className="type-small font-semibold text-muted">Theme</p>
                    <ThemeToggle />
                  </div>
                </div>

                {libraryStats ? (
                  <div className="mt-auto rounded-[18px] border border-line bg-surface p-4">
                    <p className="type-small text-muted">Your library</p>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="font-display text-2xl text-text tabular-nums">
                          {libraryStats.lists}
                        </p>
                        <p className="type-small text-muted">
                          {libraryStats.lists === 1 ? "List" : "Lists"}
                        </p>
                      </div>
                      <div>
                        <p className="font-display text-2xl text-text tabular-nums">
                          {libraryStats.plans}
                        </p>
                        <p className="type-small text-muted">
                          {libraryStats.plans === 1 ? "Plan" : "Plans"}
                        </p>
                      </div>
                      <div>
                        <p className="font-display text-2xl text-text tabular-nums">
                          {libraryStats.streak}d
                        </p>
                        <p className="type-small text-muted">Streak</p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <InvertedFooter />

      {/* Mobile bottom tab bar (< 768px) with safe-area padding */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur-md safe-bottom md:hidden"
      >
        <ul className="grid grid-cols-5 px-2 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = MOBILE_ICONS[item.href] ?? Home;
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-medium transition-colors",
                    active ? "text-text" : "text-muted hover:text-text",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-7 w-12 place-items-center rounded-full transition-colors",
                      active ? "bg-solid text-on-solid" : "",
                    )}
                  >
                    <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

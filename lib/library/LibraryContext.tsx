"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { defaultLibraryRepo } from "@/lib/library/repo";
import { buildSnapshotFromTmdb } from "@/lib/tmdb/seed";
import type {
  CreateNoteInput,
  CreatePlanInput,
  CreateWatchlistInput,
  LibraryCounts,
  LibraryRepo,
  LibrarySnapshot,
  ListColorKey,
  Title,
  UpdateWatchlistInput,
  Watchlist,
} from "@/lib/library/types";

interface LibraryContextValue {
  snapshot: LibrarySnapshot | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  repo: LibraryRepo;
  createWatchlist: (input: CreateWatchlistInput) => Promise<Watchlist>;
  updateWatchlist: (id: string, input: UpdateWatchlistInput) => Promise<Watchlist>;
  deleteWatchlist: (id: string) => Promise<void>;
  setTitleInList: (listId: string, titleId: string, included: boolean) => Promise<void>;
  reorderListItems: (listId: string, orderedTitleIds: string[]) => Promise<void>;
  toggleFavorite: (titleId: string) => Promise<void>;
  toggleEpisodeWatched: (titleId: string, episodeId: string) => Promise<void>;
  markSeasonWatched: (
    titleId: string,
    seasonNumber: number,
    watched: boolean,
  ) => Promise<void>;
  markMovieWatched: (titleId: string, watched: boolean) => Promise<void>;
  createPlan: (input: CreatePlanInput) => Promise<void>;
  updatePlan: (id: string, input: Partial<CreatePlanInput>) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  createNote: (input: CreateNoteInput) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  saveSharedListCopy: (
    name: string,
    description: string,
    color: ListColorKey,
    emoji: string,
    titleIds: string[],
  ) => Promise<Watchlist>;
  upsertTitle: (title: Title) => Promise<Title>;
  upsertTitles: (titles: Title[]) => Promise<void>;
  exportData: () => Promise<string>;
  importData: (json: string) => Promise<void>;
  resetData: () => Promise<void>;
  getCounts: () => Promise<LibraryCounts>;
  dataSource: "tmdb" | "mock";
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({
  children,
  repo = defaultLibraryRepo,
}: {
  children: ReactNode;
  repo?: LibraryRepo;
}) {
  const repoRef = useRef(repo);
  const [snapshot, setSnapshot] = useState<LibrarySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<"tmdb" | "mock">("tmdb");
  const hydratedTmdbRef = useRef(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!hydratedTmdbRef.current) {
        const cached = await repoRef.current.hydrateFromCache?.();
        if (cached) {
          const isTmdbCached = cached.titles.some((t) =>
            t.id.startsWith("tmdb-"),
          );
          hydratedTmdbRef.current = true;
          setDataSource(isTmdbCached || cached.titles.length === 0 ? "tmdb" : "mock");
          setSnapshot(cached);
          setLoading(false);

          // Refresh TMDB catalog metadata in the background without touching user data
          if (isTmdbCached || cached.titles.length === 0) {
            void fetch("/api/tmdb/catalog")
              .then((res) => (res.ok ? res.json() : null))
              .then(async (data: { titles?: Title[] } | null) => {
                if (!data || !Array.isArray(data.titles) || data.titles.length === 0) {
                  return;
                }
                await repoRef.current.upsertTitles(data.titles);
                const refreshed = await repoRef.current.getSnapshot();
                setDataSource("tmdb");
                setSnapshot(refreshed);
              })
              .catch(() => {
                // Keep cached snapshot when offline or if TMDB is unreachable
              });
          }
          return;
        }

        const res = await fetch("/api/tmdb/catalog");
        if (res.ok) {
          const data = (await res.json()) as { titles?: Title[] };
          if (Array.isArray(data.titles) && data.titles.length > 0) {
            const tmdbSnapshot = buildSnapshotFromTmdb(data.titles);
            const next = await repoRef.current.replaceSnapshot(tmdbSnapshot);
            hydratedTmdbRef.current = true;
            setDataSource("tmdb");
            setSnapshot(next);
            return;
          }
        }
        const fallback = await repoRef.current.getSnapshot();
        const savedFallback = await repoRef.current.replaceSnapshot(fallback);
        hydratedTmdbRef.current = true;
        setDataSource("mock");
        setSnapshot(savedFallback);
        return;
      }
      const next = await repoRef.current.getSnapshot();
      setSnapshot(next);
    } catch (err) {
      // Fall back gracefully to local snapshot if TMDB is unreachable
      try {
        const fallback = await repoRef.current.getSnapshot();
        const savedFallback = hydratedTmdbRef.current
          ? fallback
          : await repoRef.current.replaceSnapshot(fallback);
        hydratedTmdbRef.current = true;
        setDataSource("mock");
        setSnapshot(savedFallback);
      } catch {
        setError(
          err instanceof Error ? err.message : "Could not load your library data.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshSilently = useCallback(async () => {
    const next = await repoRef.current.getSnapshot();
    setSnapshot(next);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const createWatchlist = useCallback(
    async (input: CreateWatchlistInput) => {
      const created = await repoRef.current.createWatchlist(input);
      await refreshSilently();
      return created;
    },
    [refreshSilently],
  );

  const updateWatchlist = useCallback(
    async (id: string, input: UpdateWatchlistInput) => {
      const updated = await repoRef.current.updateWatchlist(id, input);
      await refreshSilently();
      return updated;
    },
    [refreshSilently],
  );

  const deleteWatchlist = useCallback(
    async (id: string) => {
      await repoRef.current.deleteWatchlist(id);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const setTitleInList = useCallback(
    async (listId: string, titleId: string, included: boolean) => {
      await repoRef.current.setTitleInList(listId, titleId, included);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const reorderListItems = useCallback(
    async (listId: string, orderedTitleIds: string[]) => {
      await repoRef.current.reorderListItems(listId, orderedTitleIds);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const toggleFavorite = useCallback(
    async (titleId: string) => {
      await repoRef.current.toggleFavorite(titleId);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const toggleEpisodeWatched = useCallback(
    async (titleId: string, episodeId: string) => {
      await repoRef.current.toggleEpisodeWatched(titleId, episodeId);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const markSeasonWatched = useCallback(
    async (titleId: string, seasonNumber: number, watched: boolean) => {
      await repoRef.current.markSeasonWatched(titleId, seasonNumber, watched);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const markMovieWatched = useCallback(
    async (titleId: string, watched: boolean) => {
      await repoRef.current.markMovieWatched(titleId, watched);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const createPlan = useCallback(
    async (input: CreatePlanInput) => {
      await repoRef.current.createPlan(input);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const updatePlan = useCallback(
    async (id: string, input: Partial<CreatePlanInput>) => {
      await repoRef.current.updatePlan(id, input);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const deletePlan = useCallback(
    async (id: string) => {
      await repoRef.current.deletePlan(id);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const createNote = useCallback(
    async (input: CreateNoteInput) => {
      await repoRef.current.createNote(input);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const deleteNote = useCallback(
    async (id: string) => {
      await repoRef.current.deleteNote(id);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const saveSharedListCopy = useCallback(
    async (
      name: string,
      description: string,
      color: ListColorKey,
      emoji: string,
      titleIds: string[],
    ) => {
      const created = await repoRef.current.saveSharedListCopy(
        name,
        description,
        color,
        emoji,
        titleIds,
      );
      await refreshSilently();
      return created;
    },
    [refreshSilently],
  );

  const upsertTitle = useCallback(
    async (title: Title) => {
      const saved = await repoRef.current.upsertTitle(title);
      await refreshSilently();
      return saved;
    },
    [refreshSilently],
  );

  const upsertTitles = useCallback(
    async (titles: Title[]) => {
      if (titles.length === 0) return;
      await repoRef.current.upsertTitles(titles);
      await refreshSilently();
    },
    [refreshSilently],
  );

  const exportData = useCallback(() => repoRef.current.exportData(), []);

  const importData = useCallback(async (json: string) => {
    const next = await repoRef.current.importData(json);
    setSnapshot(next);
  }, []);

  const resetData = useCallback(async () => {
    const next = await repoRef.current.resetData();
    setSnapshot(next);
  }, []);

  const getCounts = useCallback(() => repoRef.current.getCounts(), []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      snapshot,
      loading,
      error,
      reload,
      repo: repoRef.current,
      createWatchlist,
      updateWatchlist,
      deleteWatchlist,
      setTitleInList,
      reorderListItems,
      toggleFavorite,
      toggleEpisodeWatched,
      markSeasonWatched,
      markMovieWatched,
      createPlan,
      updatePlan,
      deletePlan,
      createNote,
      deleteNote,
      saveSharedListCopy,
      upsertTitle,
      upsertTitles,
      exportData,
      importData,
      resetData,
      getCounts,
      dataSource,
    }),
    [
      snapshot,
      loading,
      error,
      reload,
      createWatchlist,
      updateWatchlist,
      deleteWatchlist,
      setTitleInList,
      reorderListItems,
      toggleFavorite,
      toggleEpisodeWatched,
      markSeasonWatched,
      markMovieWatched,
      createPlan,
      updatePlan,
      deletePlan,
      createNote,
      deleteNote,
      saveSharedListCopy,
      upsertTitle,
      upsertTitles,
      exportData,
      importData,
      resetData,
      getCounts,
      dataSource,
    ],
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibrary must be used inside <LibraryProvider />");
  }
  return ctx;
}

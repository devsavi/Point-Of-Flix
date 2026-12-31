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
import type {
  CreateNoteInput,
  CreatePlanInput,
  CreateWatchlistInput,
  LibraryCounts,
  LibraryRepo,
  LibrarySnapshot,
  ListColorKey,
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
  exportData: () => Promise<string>;
  importData: (json: string) => Promise<void>;
  resetData: () => Promise<void>;
  getCounts: () => Promise<LibraryCounts>;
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

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await repoRef.current.getSnapshot();
      setSnapshot(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your library data.",
      );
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
      exportData,
      importData,
      resetData,
      getCounts,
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
      exportData,
      importData,
      resetData,
      getCounts,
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

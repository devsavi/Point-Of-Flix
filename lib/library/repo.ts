import { APP_NAME } from "@/lib/brand";
import {
  createEmptyUserSnapshot,
  createSeedSnapshot,
} from "@/lib/library/mockData";
import type {
  CreateNoteInput,
  CreatePlanInput,
  CreateWatchlistInput,
  LibraryCounts,
  LibraryRepo,
  LibrarySnapshot,
  ListColorKey,
  ListItem,
  Note,
  Plan,
  Title,
  Tracking,
  UpdateWatchlistInput,
  Watchlist,
} from "@/lib/library/types";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getAllEpisodeIds(title: Title): string[] {
  if (title.type === "movie") return [`movie:${title.id}`];
  return (title.seasons ?? []).flatMap((s) => s.episodes.map((e) => e.id));
}

function computeStatus(title: Title, watchedIds: string[]): Tracking["status"] {
  const all = getAllEpisodeIds(title);
  if (all.length === 0 || watchedIds.length === 0) return "planned";
  const validSet = new Set(all);
  const validWatchedCount = new Set(watchedIds.filter((id) => validSet.has(id))).size;
  if (validWatchedCount === 0) return "planned";
  if (validWatchedCount >= all.length) return "completed";
  return "watching";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function hasStringId(value: unknown): boolean {
  return isRecord(value) && typeof value.id === "string" && value.id.length > 0;
}

function isValidSnapshot(value: unknown): value is LibrarySnapshot {
  if (!isRecord(value)) return false;
  if (
    value.version !== undefined &&
    (typeof value.version !== "number" || !Number.isFinite(value.version) || value.version < 1)
  ) {
    return false;
  }
  return (
    Array.isArray(value.titles) &&
    value.titles.every(hasStringId) &&
    Array.isArray(value.watchlists) &&
    value.watchlists.every(hasStringId) &&
    Array.isArray(value.list_items) &&
    value.list_items.every(hasStringId) &&
    Array.isArray(value.tracking) &&
    value.tracking.every(
      (t) => isRecord(t) && typeof t.title_id === "string" && Array.isArray(t.watched_episode_ids),
    ) &&
    Array.isArray(value.watch_events) &&
    value.watch_events.every(hasStringId) &&
    Array.isArray(value.plans) &&
    value.plans.every(hasStringId) &&
    Array.isArray(value.notes) &&
    value.notes.every(hasStringId) &&
    Array.isArray(value.milestones) &&
    value.milestones.every(hasStringId)
  );
}

const IDB_DB_NAME = "point-of-flix-library";
const IDB_STORE_NAME = "snapshots";
const IDB_RECORD_KEY = "active";
const LOCAL_STORAGE_KEY = "point-of-flix:library-snapshot:v1";

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function readIdbSnapshot(): Promise<LibrarySnapshot | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  try {
    const db = await openLibraryDb();
    try {
      return await new Promise<LibrarySnapshot | null>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, "readonly");
        const store = tx.objectStore(IDB_STORE_NAME);
        const req = store.get(IDB_RECORD_KEY);
        req.onsuccess = () => {
          const result: unknown = req.result;
          resolve(isValidSnapshot(result) ? clone(result) : null);
        };
        req.onerror = () => reject(req.error ?? new Error("Failed to read IndexedDB"));
      });
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

async function writeIdbSnapshot(snapshot: LibrarySnapshot): Promise<boolean> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return false;
  }
  try {
    const db = await openLibraryDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, "readwrite");
        const store = tx.objectStore(IDB_STORE_NAME);
        store.put(snapshot, IDB_RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("Failed to write IndexedDB"));
        tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
      });
      return true;
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}

function readLocalStorageSnapshot(): LibrarySnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidSnapshot(parsed) ? clone(parsed) : null;
  } catch {
    return null;
  }
}

function writeLocalStorageSnapshot(snapshot: LibrarySnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/**
 * In-memory LibraryRepo implementation seeded with original mock data.
 * Designed as a clean drop-in seam for persistent repositories.
 */
export class InMemoryLibraryRepo implements LibraryRepo {
  protected state: LibrarySnapshot;

  constructor(initial?: LibrarySnapshot) {
    this.state = clone(initial ?? createSeedSnapshot());
  }

  private getOrCreateTracking(titleId: string): Tracking {
    let record = this.state.tracking.find((t) => t.title_id === titleId);
    if (!record) {
      record = {
        title_id: titleId,
        watched_episode_ids: [],
        favorite: false,
        status: "planned",
        updated_at: new Date().toISOString(),
      };
      this.state.tracking.push(record);
    }
    return record;
  }

  async getSnapshot(): Promise<LibrarySnapshot> {
    return clone(this.state);
  }

  async getTitles(): Promise<Title[]> {
    return clone(this.state.titles);
  }

  async getTitleById(id: string): Promise<Title | null> {
    const found = this.state.titles.find((t) => t.id === id);
    return found ? clone(found) : null;
  }

  async getWatchlists(): Promise<Watchlist[]> {
    return clone(this.state.watchlists);
  }

  async getWatchlistById(id: string): Promise<Watchlist | null> {
    const found = this.state.watchlists.find((w) => w.id === id);
    return found ? clone(found) : null;
  }

  async createWatchlist(input: CreateWatchlistInput): Promise<Watchlist> {
    const now = new Date().toISOString();
    const watchlist: Watchlist = {
      id: makeId("list"),
      name: input.name.trim(),
      description: input.description.trim(),
      color: input.color,
      emoji: input.emoji || "action",
      created_at: now,
      updated_at: now,
    };
    this.state.watchlists.unshift(watchlist);
    return clone(watchlist);
  }

  async updateWatchlist(id: string, input: UpdateWatchlistInput): Promise<Watchlist> {
    const found = this.state.watchlists.find((w) => w.id === id);
    if (!found) throw new Error(`List "${id}" was not found.`);
    if (input.name !== undefined) found.name = input.name.trim();
    if (input.description !== undefined) found.description = input.description.trim();
    if (input.color !== undefined) found.color = input.color;
    if (input.emoji !== undefined) found.emoji = input.emoji;
    found.updated_at = new Date().toISOString();
    return clone(found);
  }

  async deleteWatchlist(id: string): Promise<void> {
    this.state.watchlists = this.state.watchlists.filter((w) => w.id !== id);
    this.state.list_items = this.state.list_items.filter((li) => li.list_id !== id);
    this.state.plans = this.state.plans.filter(
      (p) => !(p.target_type === "list" && p.target_id === id),
    );
  }

  async getListItems(listId?: string): Promise<ListItem[]> {
    const filtered = listId
      ? this.state.list_items.filter((li) => li.list_id === listId)
      : this.state.list_items;
    return clone([...filtered].sort((a, b) => a.position - b.position));
  }

  async setTitleInList(listId: string, titleId: string, included: boolean): Promise<void> {
    const existingIndex = this.state.list_items.findIndex(
      (li) => li.list_id === listId && li.title_id === titleId,
    );
    if (included && existingIndex === -1) {
      const currentItems = this.state.list_items.filter((li) => li.list_id === listId);
      this.state.list_items.push({
        id: makeId("li"),
        list_id: listId,
        title_id: titleId,
        position: currentItems.length,
        added_at: new Date().toISOString(),
      });
    } else if (!included && existingIndex !== -1) {
      this.state.list_items.splice(existingIndex, 1);
      const rest = this.state.list_items
        .filter((li) => li.list_id === listId)
        .sort((a, b) => a.position - b.position);
      rest.forEach((item, index) => {
        item.position = index;
      });
    }
    const list = this.state.watchlists.find((w) => w.id === listId);
    if (list) list.updated_at = new Date().toISOString();
  }

  async reorderListItems(listId: string, orderedTitleIds: string[]): Promise<void> {
    const rank = new Map<string, number>();
    orderedTitleIds.forEach((titleId, idx) => rank.set(titleId, idx));
    const listItems = this.state.list_items.filter((li) => li.list_id === listId);
    listItems.forEach((item) => {
      const nextPos = rank.get(item.title_id);
      if (nextPos !== undefined) item.position = nextPos;
    });
    const list = this.state.watchlists.find((w) => w.id === listId);
    if (list) list.updated_at = new Date().toISOString();
  }

  async toggleFavorite(titleId: string): Promise<Tracking> {
    const record = this.getOrCreateTracking(titleId);
    record.favorite = !record.favorite;
    record.updated_at = new Date().toISOString();
    return clone(record);
  }

  async toggleEpisodeWatched(titleId: string, episodeId: string): Promise<Tracking> {
    const title = this.state.titles.find((t) => t.id === titleId);
    if (!title) throw new Error(`Title "${titleId}" was not found.`);
    const record = this.getOrCreateTracking(titleId);
    const has = record.watched_episode_ids.includes(episodeId);
    if (has) {
      const movieMarker = `movie:${titleId}`;
      record.watched_episode_ids = record.watched_episode_ids.filter((id) => id !== episodeId);
      this.state.watch_events = this.state.watch_events.filter(
        (ev) =>
          !(
            ev.title_id === titleId &&
            (ev.episode_id === episodeId ||
              (episodeId === movieMarker && !ev.episode_id))
          ),
      );
    } else {
      record.watched_episode_ids = [...record.watched_episode_ids, episodeId];
      const episode = title.seasons
        ?.flatMap((s) => s.episodes)
        .find((ep) => ep.id === episodeId);
      this.state.watch_events.unshift({
        id: makeId("we"),
        title_id: titleId,
        episode_id: episodeId,
        minutes: episode?.runtime ?? title.runtime,
        watched_at: new Date().toISOString(),
      });
    }
    record.status = computeStatus(title, record.watched_episode_ids);
    record.updated_at = new Date().toISOString();
    return clone(record);
  }

  async markSeasonWatched(
    titleId: string,
    seasonNumber: number,
    watched: boolean,
  ): Promise<Tracking> {
    const title = this.state.titles.find((t) => t.id === titleId);
    if (!title) throw new Error(`Title "${titleId}" was not found.`);
    const season = title.seasons?.find((s) => s.season_number === seasonNumber);
    if (!season) throw new Error(`Season ${seasonNumber} not found.`);
    const record = this.getOrCreateTracking(titleId);
    const seasonIds = new Set(season.episodes.map((e) => e.id));
    if (watched) {
      const existing = new Set(record.watched_episode_ids);
      const now = new Date().toISOString();
      for (const ep of season.episodes) {
        if (!existing.has(ep.id)) {
          existing.add(ep.id);
          this.state.watch_events.unshift({
            id: makeId("we"),
            title_id: titleId,
            episode_id: ep.id,
            minutes: ep.runtime,
            watched_at: now,
          });
        }
      }
      record.watched_episode_ids = Array.from(existing);
    } else {
      record.watched_episode_ids = record.watched_episode_ids.filter(
        (id) => !seasonIds.has(id),
      );
      this.state.watch_events = this.state.watch_events.filter(
        (ev) => !(ev.title_id === titleId && ev.episode_id && seasonIds.has(ev.episode_id)),
      );
    }
    record.status = computeStatus(title, record.watched_episode_ids);
    record.updated_at = new Date().toISOString();
    return clone(record);
  }

  async markMovieWatched(titleId: string, watched: boolean): Promise<Tracking> {
    const title = this.state.titles.find((t) => t.id === titleId);
    if (!title) throw new Error(`Title "${titleId}" was not found.`);
    const record = this.getOrCreateTracking(titleId);
    const marker = `movie:${titleId}`;
    if (watched) {
      if (!record.watched_episode_ids.includes(marker)) {
        record.watched_episode_ids = [marker];
        this.state.watch_events.unshift({
          id: makeId("we"),
          title_id: titleId,
          episode_id: marker,
          minutes: title.runtime,
          watched_at: new Date().toISOString(),
        });
      }
    } else {
      record.watched_episode_ids = [];
      this.state.watch_events = this.state.watch_events.filter(
        (ev) =>
          !(
            ev.title_id === titleId &&
            (!ev.episode_id || ev.episode_id === marker)
          ),
      );
    }
    record.status = computeStatus(title, record.watched_episode_ids);
    record.updated_at = new Date().toISOString();
    return clone(record);
  }

  async createPlan(input: CreatePlanInput): Promise<Plan> {
    const plan: Plan = {
      id: makeId("plan"),
      target_type: input.target_type,
      target_id: input.target_id,
      label: input.label.trim(),
      start_date: input.start_date,
      deadline: input.deadline,
      watch_days: [...input.watch_days],
      created_at: new Date().toISOString(),
    };
    this.state.plans.unshift(plan);
    return clone(plan);
  }

  async updatePlan(id: string, input: Partial<CreatePlanInput>): Promise<Plan> {
    const found = this.state.plans.find((p) => p.id === id);
    if (!found) throw new Error(`Plan "${id}" was not found.`);
    if (input.label !== undefined) found.label = input.label.trim();
    if (input.start_date !== undefined) found.start_date = input.start_date;
    if (input.deadline !== undefined) found.deadline = input.deadline;
    if (input.watch_days !== undefined) found.watch_days = [...input.watch_days];
    if (input.target_type !== undefined) found.target_type = input.target_type;
    if (input.target_id !== undefined) found.target_id = input.target_id;
    return clone(found);
  }

  async deletePlan(id: string): Promise<void> {
    this.state.plans = this.state.plans.filter((p) => p.id !== id);
  }

  async createNote(input: CreateNoteInput): Promise<Note> {
    const note: Note = {
      id: makeId("note"),
      title_id: input.title_id,
      body: input.body.trim(),
      spoiler: input.spoiler,
      episode_ref: input.episode_ref?.trim() || undefined,
      created_at: new Date().toISOString(),
    };
    this.state.notes.unshift(note);
    return clone(note);
  }

  async deleteNote(id: string): Promise<void> {
    this.state.notes = this.state.notes.filter((n) => n.id !== id);
  }

  async saveSharedListCopy(
    name: string,
    description: string,
    color: ListColorKey,
    emoji: string,
    titleIds: string[],
  ): Promise<Watchlist> {
    const created = await this.createWatchlist({
      name: `${name} (copy)`,
      description,
      color,
      emoji,
    });
    const validIds = new Set(this.state.titles.map((t) => t.id));
    const uniqueIds = Array.from(new Set(titleIds));
    uniqueIds
      .filter((id) => validIds.has(id))
      .forEach((titleId, position) => {
        this.state.list_items.push({
          id: makeId("li"),
          list_id: created.id,
          title_id: titleId,
          position,
          added_at: new Date().toISOString(),
        });
      });
    return created;
  }

  async upsertTitle(title: Title): Promise<Title> {
    const idx = this.state.titles.findIndex((t) => t.id === title.id);
    if (idx === -1) {
      this.state.titles.push(clone(title));
    } else {
      const existing = this.state.titles[idx]!;
      this.state.titles[idx] = clone({
        ...existing,
        ...title,
        gallery_images: title.gallery_images ?? existing.gallery_images,
        watch_providers: title.watch_providers ?? existing.watch_providers,
        watch_providers_link:
          title.watch_providers_link !== undefined
            ? title.watch_providers_link
            : existing.watch_providers_link,
        total_seasons: title.total_seasons ?? existing.total_seasons,
      });
    }
    const stored = idx === -1 ? title : this.state.titles[idx]!;
    const tracking = this.state.tracking.find((t) => t.title_id === stored.id);
    if (tracking) {
      tracking.status = computeStatus(stored, tracking.watched_episode_ids);
    }
    return clone(stored);
  }

  async upsertTitles(titles: Title[]): Promise<void> {
    for (const title of titles) {
      const idx = this.state.titles.findIndex((t) => t.id === title.id);
      if (idx === -1) {
        this.state.titles.push(clone(title));
      } else {
        const existing = this.state.titles[idx]!;
        const existingEpCount =
          existing.seasons?.reduce((sum, s) => sum + s.episodes.length, 0) ?? 0;
        const incomingEpCount =
          title.seasons?.reduce((sum, s) => sum + s.episodes.length, 0) ?? 0;
        const keepExistingSeasons = existingEpCount > incomingEpCount;
        const keepExistingCast = existing.cast.length > title.cast.length;
        const merged: Title = {
          ...existing,
          ...title,
          cast: keepExistingCast ? existing.cast : title.cast,
          seasons: keepExistingSeasons ? existing.seasons : title.seasons,
          total_seasons:
            Math.max(existing.total_seasons ?? 0, title.total_seasons ?? 0) ||
            undefined,
          gallery_images:
            title.gallery_images && title.gallery_images.length > 0
              ? title.gallery_images
              : existing.gallery_images,
          watch_providers:
            title.watch_providers && title.watch_providers.length > 0
              ? title.watch_providers
              : existing.watch_providers,
          watch_providers_link:
            title.watch_providers_link ?? existing.watch_providers_link,
        };
        this.state.titles[idx] = clone(merged);
        const tracking = this.state.tracking.find((t) => t.title_id === merged.id);
        if (tracking) {
          tracking.status = computeStatus(merged, tracking.watched_episode_ids);
        }
      }
    }
  }

  async replaceSnapshot(snapshot: LibrarySnapshot): Promise<LibrarySnapshot> {
    this.state = clone(snapshot);
    return clone(this.state);
  }

  async exportData(): Promise<string> {
    this.state.exported_at = new Date().toISOString();
    return JSON.stringify(this.state, null, 2);
  }

  async importData(json: string): Promise<LibrarySnapshot> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error("The selected file is not valid JSON.");
    }
    if (!isValidSnapshot(parsed)) {
      throw new Error(
        `The JSON file is missing required ${APP_NAME} collections (titles, watchlists, list_items, tracking, watch_events, plans, notes, milestones).`,
      );
    }
    this.state = clone(parsed);
    return clone(this.state);
  }

  async resetData(): Promise<LibrarySnapshot> {
    this.state = clone(createEmptyUserSnapshot(this.state.titles));
    return clone(this.state);
  }

  async getCounts(): Promise<LibraryCounts> {
    return {
      titles: this.state.titles.length,
      watchlists: this.state.watchlists.length,
      list_items: this.state.list_items.length,
      watch_events: this.state.watch_events.length,
      plans: this.state.plans.length,
      notes: this.state.notes.length,
      favorites: this.state.tracking.filter((t) => t.favorite).length,
    };
  }
}

export class PersistentLibraryRepo extends InMemoryLibraryRepo {
  private writeChain: Promise<void> = Promise.resolve();

  private persist(): Promise<void> {
    if (typeof window === "undefined") return Promise.resolve();
    const snapshot = clone(this.state);
    this.writeChain = this.writeChain.then(async () => {
      const savedToIdb = await writeIdbSnapshot(snapshot);
      if (!savedToIdb) {
        writeLocalStorageSnapshot(snapshot);
      }
    });
    return this.writeChain;
  }

  async hydrateFromCache(): Promise<LibrarySnapshot | null> {
    if (typeof window === "undefined") return null;
    const cached = (await readIdbSnapshot()) ?? readLocalStorageSnapshot();
    if (!cached) return null;
    this.state = clone(cached);
    return clone(this.state);
  }

  override async createWatchlist(input: CreateWatchlistInput): Promise<Watchlist> {
    const result = await super.createWatchlist(input);
    await this.persist();
    return result;
  }

  override async updateWatchlist(
    id: string,
    input: UpdateWatchlistInput,
  ): Promise<Watchlist> {
    const result = await super.updateWatchlist(id, input);
    await this.persist();
    return result;
  }

  override async deleteWatchlist(id: string): Promise<void> {
    await super.deleteWatchlist(id);
    await this.persist();
  }

  override async setTitleInList(
    listId: string,
    titleId: string,
    included: boolean,
  ): Promise<void> {
    await super.setTitleInList(listId, titleId, included);
    await this.persist();
  }

  override async reorderListItems(
    listId: string,
    orderedTitleIds: string[],
  ): Promise<void> {
    await super.reorderListItems(listId, orderedTitleIds);
    await this.persist();
  }

  override async toggleFavorite(titleId: string): Promise<Tracking> {
    const result = await super.toggleFavorite(titleId);
    await this.persist();
    return result;
  }

  override async toggleEpisodeWatched(
    titleId: string,
    episodeId: string,
  ): Promise<Tracking> {
    const result = await super.toggleEpisodeWatched(titleId, episodeId);
    await this.persist();
    return result;
  }

  override async markSeasonWatched(
    titleId: string,
    seasonNumber: number,
    watched: boolean,
  ): Promise<Tracking> {
    const result = await super.markSeasonWatched(titleId, seasonNumber, watched);
    await this.persist();
    return result;
  }

  override async markMovieWatched(
    titleId: string,
    watched: boolean,
  ): Promise<Tracking> {
    const result = await super.markMovieWatched(titleId, watched);
    await this.persist();
    return result;
  }

  override async createPlan(input: CreatePlanInput): Promise<Plan> {
    const result = await super.createPlan(input);
    await this.persist();
    return result;
  }

  override async updatePlan(
    id: string,
    input: Partial<CreatePlanInput>,
  ): Promise<Plan> {
    const result = await super.updatePlan(id, input);
    await this.persist();
    return result;
  }

  override async deletePlan(id: string): Promise<void> {
    await super.deletePlan(id);
    await this.persist();
  }

  override async createNote(input: CreateNoteInput): Promise<Note> {
    const result = await super.createNote(input);
    await this.persist();
    return result;
  }

  override async deleteNote(id: string): Promise<void> {
    await super.deleteNote(id);
    await this.persist();
  }

  override async saveSharedListCopy(
    name: string,
    description: string,
    color: ListColorKey,
    emoji: string,
    titleIds: string[],
  ): Promise<Watchlist> {
    const result = await super.saveSharedListCopy(
      name,
      description,
      color,
      emoji,
      titleIds,
    );
    await this.persist();
    return result;
  }

  override async upsertTitle(title: Title): Promise<Title> {
    const result = await super.upsertTitle(title);
    await this.persist();
    return result;
  }

  override async upsertTitles(titles: Title[]): Promise<void> {
    if (titles.length === 0) return;
    await super.upsertTitles(titles);
    await this.persist();
  }

  override async replaceSnapshot(
    snapshot: LibrarySnapshot,
  ): Promise<LibrarySnapshot> {
    const result = await super.replaceSnapshot(snapshot);
    await this.persist();
    return result;
  }

  override async importData(json: string): Promise<LibrarySnapshot> {
    const result = await super.importData(json);
    await this.persist();
    return result;
  }

  override async resetData(): Promise<LibrarySnapshot> {
    const result = await super.resetData();
    await this.persist();
    return result;
  }
}

export const defaultLibraryRepo: LibraryRepo = new PersistentLibraryRepo();

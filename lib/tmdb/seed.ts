import { createEmptyUserSnapshot } from "@/lib/library/mockData";
import type { LibrarySnapshot, Title } from "@/lib/library/types";

/**
 * Builds an initial LibrarySnapshot containing the live TMDB title catalog
 * with no pre-selected user data (lists, tracking, watch events, plans, notes,
 * or earned milestones) until the user starts interacting with the app.
 */
export function buildSnapshotFromTmdb(titles: Title[]): LibrarySnapshot {
  return createEmptyUserSnapshot(titles);
}

import type { Metadata } from "next";
import { TitleDetailView } from "@/features/detail/TitleDetailView";
import { fetchTmdbTitleDetail } from "@/lib/tmdb/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const match = id.match(/^tmdb-tv-(\d+)$/);

  if (match) {
    const tmdbId = Number(match[1]);
    if (Number.isInteger(tmdbId) && tmdbId > 0) {
      try {
        const title = await fetchTmdbTitleDetail("tv", tmdbId, {
          maxSeasons: 0,
        });
        const year = title.year ? ` (${title.year})` : "";
        return {
          title: `${title.name}${year}`,
          description:
            title.overview?.slice(0, 160) ||
            `Track episodes and seasons of ${title.name}, take notes, and add it to your watchlists on Point Of Flix.`,
          alternates: {
            canonical: `/tv/${id}`,
          },
        };
      } catch {
        // Fall back to generic TV metadata if TMDB is unavailable
      }
    }
  }

  return {
    title: "TV show details",
    description:
      "Track seasons and episodes, write personal notes, set deadlines, and manage watchlist membership for this TV series on Point Of Flix.",
    alternates: {
      canonical: `/tv/${id}`,
    },
  };
}

export default async function TvDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TitleDetailView id={id} expectedType="tv" />;
}

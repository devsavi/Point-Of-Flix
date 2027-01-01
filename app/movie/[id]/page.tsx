import type { Metadata } from "next";
import { TitleDetailView } from "@/features/detail/TitleDetailView";
import { fetchTmdbTitleDetail } from "@/lib/tmdb/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const match = id.match(/^tmdb-movie-(\d+)$/);

  if (match) {
    const tmdbId = Number(match[1]);
    if (Number.isInteger(tmdbId) && tmdbId > 0) {
      try {
        const title = await fetchTmdbTitleDetail("movie", tmdbId, {
          maxSeasons: 0,
        });
        const year = title.year ? ` (${title.year})` : "";
        return {
          title: `${title.name}${year}`,
          description:
            title.overview?.slice(0, 160) ||
            `Track ${title.name}, read cast details, take notes, and add it to your watchlists on Point Of Flix.`,
          alternates: {
            canonical: `/movie/${id}`,
          },
        };
      } catch {
        // Fall back to generic movie metadata if TMDB is unavailable
      }
    }
  }

  return {
    title: "Movie details",
    description:
      "Track watch status, write personal notes, set deadlines, and manage watchlist membership for this movie on Point Of Flix.",
    alternates: {
      canonical: `/movie/${id}`,
    },
  };
}

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TitleDetailView id={id} expectedType="movie" />;
}

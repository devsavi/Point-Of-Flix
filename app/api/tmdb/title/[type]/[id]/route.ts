import { NextResponse } from "next/server";
import type { MediaType } from "@/lib/library/types";
import { fetchTmdbTitleDetail, TmdbApiError } from "@/lib/tmdb/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const { type: rawType, id: rawId } = await params;

  if (rawType !== "movie" && rawType !== "tv") {
    return NextResponse.json(
      { error: "Invalid media type. Expected 'movie' or 'tv'." },
      { status: 400 },
    );
  }

  const tmdbId = Number(rawId);
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    return NextResponse.json({ error: "Invalid TMDB ID." }, { status: 400 });
  }

  try {
    const title = await fetchTmdbTitleDetail(rawType as MediaType, tmdbId, {
      maxSeasons: 20,
    });
    return NextResponse.json({ title });
  } catch (err) {
    if (err instanceof TmdbApiError && err.status === 404) {
      return NextResponse.json(
        { error: "Title not found on TMDB." },
        { status: 404 },
      );
    }
    console.error("[TMDB title detail error]", err);
    return NextResponse.json(
      { error: "Failed to load title details from TMDB." },
      { status: 500 },
    );
  }
}

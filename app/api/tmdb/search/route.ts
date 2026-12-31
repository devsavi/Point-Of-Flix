import { NextResponse } from "next/server";
import { searchTmdbPaginated } from "@/lib/tmdb/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const typeParam = searchParams.get("type") ?? "all";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;
  const type =
    typeParam === "movie" || typeParam === "tv" ? typeParam : "all";

  if (!query.trim()) {
    return NextResponse.json({
      titles: [],
      page,
      totalPages: 0,
      totalResults: 0,
    });
  }

  try {
    const result = await searchTmdbPaginated(query, type, page);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[TMDB search error]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to search catalog.",
      },
      { status: 500 },
    );
  }
}

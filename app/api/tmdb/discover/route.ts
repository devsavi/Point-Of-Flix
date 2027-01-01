import { NextResponse } from "next/server";
import { fetchTmdbDiscover } from "@/lib/tmdb/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const typeParam = searchParams.get("type") ?? "all";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const page =
    Number.isFinite(pageParam) && pageParam >= 1
      ? Math.min(500, Math.floor(pageParam))
      : 1;
  const type =
    typeParam === "movie" || typeParam === "tv" ? typeParam : "all";

  try {
    const result = await fetchTmdbDiscover(type, page);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[TMDB discover error]", err);
    return NextResponse.json(
      { error: "Failed to load catalog." },
      { status: 500 },
    );
  }
}

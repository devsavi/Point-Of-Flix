import { NextResponse } from "next/server";
import { fetchTmdbCatalog } from "@/lib/tmdb/server";

export async function GET() {
  try {
    const titles = await fetchTmdbCatalog();
    return NextResponse.json({ titles });
  } catch (err) {
    console.error("[TMDB catalog error]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load catalog from TMDB.",
      },
      { status: 500 },
    );
  }
}

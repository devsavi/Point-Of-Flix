import type { Metadata } from "next";
import { DiscoverView } from "@/features/discover/DiscoverView";

export const metadata: Metadata = {
  title: "Discover",
  description:
    "Search and explore trending movies and TV shows powered by TMDB, then add titles straight to your watchlists.",
  alternates: {
    canonical: "/discover",
  },
};

export default function DiscoverPage() {
  return <DiscoverView />;
}

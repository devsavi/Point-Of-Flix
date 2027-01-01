import type { Metadata } from "next";
import { FavoritesListView } from "@/features/lists/FavoritesListView";

export const metadata: Metadata = {
  title: "Favorites",
  description:
    "Every movie and TV show you have hearted across Point Of Flix, gathered automatically in one smart list.",
  alternates: {
    canonical: "/lists/favorites",
  },
};

export default function FavoritesPage() {
  return <FavoritesListView />;
}

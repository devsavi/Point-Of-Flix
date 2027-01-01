import type { Metadata } from "next";
import { ListsView } from "@/features/lists/ListsView";

export const metadata: Metadata = {
  title: "Lists",
  description:
    "Organize movies and TV series into custom watchlists, rank what comes next, and monitor your completion progress.",
  alternates: {
    canonical: "/lists",
  },
};

export default function ListsPage() {
  return <ListsView />;
}

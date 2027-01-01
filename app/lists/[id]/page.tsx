import type { Metadata } from "next";
import { ListDetailView } from "@/features/lists/ListDetailView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Watchlist",
    description:
      "View, filter, reorder, and track movies and TV shows inside this Point Of Flix watchlist.",
    alternates: {
      canonical: `/lists/${id}`,
    },
  };
}

export default async function ListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ListDetailView id={id} />;
}

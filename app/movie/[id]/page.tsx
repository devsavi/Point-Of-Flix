import { TitleDetailView } from "@/features/detail/TitleDetailView";

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TitleDetailView id={id} expectedType="movie" />;
}

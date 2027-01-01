import type { Metadata } from "next";
import { PlannerView } from "@/features/planner/PlannerView";

export const metadata: Metadata = {
  title: "Planner",
  description:
    "Schedule watch deadlines for movies, TV shows, and watchlists, and stay on pace with your viewing calendar.",
  alternates: {
    canonical: "/planner",
  },
};

export default function PlannerPage() {
  return <PlannerView />;
}

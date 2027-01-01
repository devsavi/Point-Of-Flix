import type { Metadata } from "next";
import { StatsView } from "@/features/stats/StatsView";

export const metadata: Metadata = {
  title: "Stats",
  description:
    "Measure your watch time, genre coverage, viewing streaks, and milestones across your entire movie and TV library.",
  alternates: {
    canonical: "/stats",
  },
};

export default function StatsPage() {
  return <StatsView />;
}

import type { Metadata } from "next";
import { HomeView } from "@/features/home/HomeView";

export const metadata: Metadata = {
  title: {
    absolute: "Point Of Flix — Plan what you watch",
  },
  description:
    "Track your active movies and TV shows, keep up with upcoming watch deadlines, and jump back into what you are watching next.",
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return <HomeView />;
}

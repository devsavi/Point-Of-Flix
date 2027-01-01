import type { Metadata } from "next";
import { AboutView } from "@/features/about/AboutView";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about Point Of Flix, why it was built, meet the developer Savindu Weththasinghe, and get in touch.",
  alternates: {
    canonical: "/about",
  },
};

export default function AboutPage() {
  return <AboutView />;
}

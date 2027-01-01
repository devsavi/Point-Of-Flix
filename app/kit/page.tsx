import type { Metadata } from "next";
import { KitView } from "@/features/kit/KitView";

export const metadata: Metadata = {
  title: "Component kit",
  description:
    "Internal UI component showcase and reference for Point Of Flix.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function KitPage() {
  return <KitView />;
}

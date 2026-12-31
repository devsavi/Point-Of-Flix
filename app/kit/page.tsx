import type { Metadata } from "next";
import { KitView } from "@/features/kit/KitView";

export const metadata: Metadata = {
  title: "Component kit",
};

export default function KitPage() {
  return <KitView />;
}

import type { Metadata } from "next";
import { ShareView } from "@/features/share/ShareView";

export const metadata: Metadata = {
  title: "Share",
};

export default function SharePage() {
  return <ShareView />;
}

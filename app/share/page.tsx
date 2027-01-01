import type { Metadata } from "next";
import { ShareView } from "@/features/share/ShareView";

export const metadata: Metadata = {
  title: "Share",
  description:
    "Generate shareable cards and QR codes for your watchlists, stats, and viewing progress.",
  alternates: {
    canonical: "/share",
  },
};

export default function SharePage() {
  return <ShareView />;
}

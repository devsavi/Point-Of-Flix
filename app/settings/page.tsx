import type { Metadata } from "next";
import { SettingsView } from "@/features/settings/SettingsView";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Manage your Point Of Flix preferences, appearance theme, and local library data.",
  alternates: {
    canonical: "/settings",
  },
};

export default function SettingsPage() {
  return <SettingsView />;
}

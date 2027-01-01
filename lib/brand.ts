export const APP_NAME = "Point Of Flix";
export const APP_SLUG = APP_NAME.toLowerCase().replace(/\s+/g, "-");
export const SITE_URL =
  "https://point-of-flix-git-main-savindu-weththasinghe.vercel.app";

export const TMDB_ATTRIBUTION = {
  connected: false,
  notice: "This product uses the TMDB API but is not endorsed or certified by TMDB.",
} as const;

export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Discover", href: "/discover" },
  { label: "Lists", href: "/lists" },
  { label: "Planner", href: "/planner" },
  { label: "Stats", href: "/stats" },
] as const;

export const FOOTER_COLUMNS = [
  {
    title: "Browse",
    links: [
      { label: "Home", href: "/" },
      { label: "Discover", href: "/discover" },
      { label: "Lists", href: "/lists" },
    ],
  },
  {
    title: "Plan",
    links: [
      { label: "Planner", href: "/planner" },
      { label: "Stats", href: "/stats" },
      { label: "Share", href: "/share" },
    ],
  },
  {
    title: "Library",
    links: [
      { label: "Settings", href: "/settings" },
      { label: "Component kit", href: "/kit" },
    ],
  },
] as const;

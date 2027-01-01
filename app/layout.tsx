import type { Metadata, Viewport } from "next";
import { Gloock, Urbanist } from "next/font/google";
import { Toaster } from "sonner";
import { AppShell } from "@/components/shell/AppShell";
import { ThemeProvider } from "@/components/shell/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { APP_NAME, SITE_URL } from "@/lib/brand";
import { LibraryProvider } from "@/lib/library/LibraryContext";
import "./globals.css";

const gloock = Gloock({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-gloock",
  display: "swap",
});

const urbanist = Urbanist({
  subsets: ["latin"],
  variable: "--font-urbanist",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${APP_NAME} — Plan what you watch`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "Keep multiple movie and TV watchlists, track episodes, set deadlines, measure coverage, and share your progress.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: `${APP_NAME} — Plan what you watch`,
    description:
      "Keep multiple movie and TV watchlists, track episodes, set deadlines, measure coverage, and share your progress.",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — Plan what you watch`,
    description:
      "Keep multiple movie and TV watchlists, track episodes, set deadlines, measure coverage, and share your progress.",
  },
  icons: {
    icon: [{ url: "/app-icon.svg", type: "image/svg+xml" }],
    shortcut: ["/app-icon.svg"],
    apple: ["/app-icon.svg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${gloock.variable} ${urbanist.variable}`}
    >
      <body className="font-body antialiased">
        <ThemeProvider>
          <LibraryProvider>
            <TooltipProvider delayDuration={180}>
              <AppShell>{children}</AppShell>
              <Toaster
                position="bottom-center"
                toastOptions={{
                  style: {
                    background: "var(--solid)",
                    color: "var(--on-solid)",
                    border: "1px solid var(--line)",
                    borderRadius: "9999px",
                    fontFamily: "var(--font-body)",
                  },
                }}
              />
            </TooltipProvider>
          </LibraryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

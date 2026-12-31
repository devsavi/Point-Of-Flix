"use client";

import { useState } from "react";
import { ArrowButton } from "@/components/signature/ArrowButton";
import { InvertedFooter } from "@/components/signature/InvertedFooter";
import { LinkedPillNav } from "@/components/signature/LinkedPillNav";
import { MarqueeBand } from "@/components/signature/MarqueeBand";
import { PosterCard } from "@/components/signature/PosterCard";
import { StaggeredHeadline } from "@/components/signature/StaggeredHeadline";
import { TiltedCarousel } from "@/components/signature/TiltedCarousel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { NAV_ITEMS } from "@/lib/brand";
import { posterClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import { getTitleProgress } from "@/lib/library/selectors";
import { cn } from "@/lib/utils";

const TOKEN_SWATCHES = [
  { name: "--bg", bgClass: "bg-bg", textClass: "text-text", note: "Page background" },
  { name: "--surface", bgClass: "bg-surface", textClass: "text-text", note: "Cards & inputs" },
  { name: "--tint", bgClass: "bg-tint", textClass: "text-text", note: "Feature blocks" },
  { name: "--accent", bgClass: "bg-accent", textClass: "text-on-accent", note: "Progress, focus, panels" },
  { name: "--solid", bgClass: "bg-solid", textClass: "text-on-solid", note: "Primary buttons" },
  { name: "--line", bgClass: "bg-line", textClass: "text-text", note: "Hairline borders" },
] as const;

function SignatureShowcase({
  themeClass,
  label,
  layoutPrefix,
}: {
  themeClass: "theme-light" | "theme-dark";
  label: string;
  layoutPrefix: string;
}) {
  const { snapshot, toggleFavorite } = useLibrary();
  const [activeNav, setActiveNav] = useState("/");
  const [switchOn, setSwitchOn] = useState(true);

  if (!snapshot) return null;

  const sampleTitles = snapshot.titles.slice(0, 3);
  const carouselItems = snapshot.titles.slice(0, 5);

  return (
    <section
      className={cn(
        themeClass,
        "rounded-[24px] border border-line bg-bg p-6 text-text md:p-10",
      )}
      aria-label={`${label} theme preview`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <h2 className="font-display text-3xl text-text">{label} theme</h2>
        <Badge variant="outline">Scoped CSS variables</Badge>
      </div>

      {/* Tokens */}
      <div className="mt-8">
        <h3 className="text-sm font-semibold text-muted">Color tokens</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TOKEN_SWATCHES.map((swatch) => (
            <div
              key={swatch.name}
              className={cn(
                swatch.bgClass,
                swatch.textClass,
                "flex min-h-[104px] flex-col justify-between rounded-[18px] border border-line p-3.5",
              )}
            >
              <span className="font-mono text-[12px] font-medium">
                {swatch.name}
              </span>
              <span className="text-[12px] opacity-85">{swatch.note}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 1. Linked pill nav */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">
          1. Linked pill nav (sliding solid fill)
        </p>
        <div className="mt-4 overflow-x-auto pb-2">
          <LinkedPillNav
            items={NAV_ITEMS}
            activeHref={activeNav}
            onSelect={setActiveNav}
            layoutId={`${layoutPrefix}-nav-fill`}
          />
        </div>
      </div>

      {/* 2. Arrow button */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">
          2. Arrow button (hover to rotate arrow 45°)
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <ArrowButton label="Add a title" href="/discover" />
          <ArrowButton label="View planner" href="/planner" />
          <ArrowButton label="Disabled state" disabled />
        </div>
      </div>

      {/* 3. Staggered headline */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">3. Staggered headline</p>
        <div className="mt-4">
          <StaggeredHeadline
            as="p"
            size="section"
            first="Plan what"
            second="you watch"
            aside="Track episodes, deadlines, and quiet milestones in one editorial space."
          />
        </div>
      </div>

      {/* 4. Poster cards */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">4. Poster cards</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {sampleTitles.map((title) => {
            const progress = getTitleProgress(snapshot, title);
            const tracking = snapshot.tracking.find(
              (t) => t.title_id === title.id,
            );
            return (
              <PosterCard
                key={title.id}
                title={title}
                progress={progress}
                favorite={tracking?.favorite ?? false}
                onFavorite={(t) => void toggleFavorite(t.id)}
              />
            );
          })}
        </div>
      </div>

      {/* 5. Tilted carousel */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">5. Tilted carousel</p>
        <div className="mt-4">
          <TiltedCarousel
            label={`${label} tilted carousel sample`}
            items={carouselItems}
            renderItem={(item) => (
              <div className="rounded-[18px] border border-line bg-surface p-2">
                <div
                  className={cn(
                    posterClassName(item.art),
                    "aspect-[4/5] w-full rounded-[12px]",
                  )}
                >
                  <div className="poster-gradient-scrim absolute inset-x-0 bottom-0 p-4 pt-12">
                    <p className="font-display text-xl leading-tight">
                      {item.name}
                    </p>
                    <p className="poster-caption-soft text-[13px]">{item.year}</p>
                  </div>
                </div>
              </div>
            )}
          />
        </div>
      </div>

      {/* 6. Marquee band */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">
          6. Marquee band (pauses on hover)
        </p>
        <div className="mt-3 rounded-[18px] border border-line bg-surface/60">
          <MarqueeBand />
        </div>
      </div>

      {/* Restyled shadcn/ui primitives */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">
          Restyled shadcn/ui controls
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button>Solid primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="surface">Surface</Button>
          <Button variant="tint">Tint</Button>
          <Badge variant="ahead">Ahead of pace</Badge>
          <Badge variant="track">On track</Badge>
          <Badge variant="behind">Behind pace</Badge>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input placeholder="Search pill input..." aria-label="Sample input" />
          <div className="flex items-center justify-between rounded-full border border-line bg-surface px-4 py-2">
            <span className="text-sm text-text">Include my notes</span>
            <Switch checked={switchOn} onCheckedChange={setSwitchOn} />
          </div>
        </div>
        <div className="mt-5 space-y-2">
          <div className="flex justify-between type-small text-muted">
            <span>Season coverage</span>
            <span className="tabular-nums">64%</span>
          </div>
          <Progress value={64} />
        </div>
      </div>

      {/* 7. Inverted footer preview */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-sm font-semibold text-muted">7. Inverted footer</p>
        <div className="mt-14 overflow-visible rounded-[24px]">
          <InvertedFooter className="mt-0 rounded-[24px]" />
        </div>
      </div>
    </section>
  );
}

export function KitView() {
  return (
    <div className="container-reel py-10 md:py-16 space-y-12">
      <header className="max-w-2xl">
        <Badge variant="tint">Design system</Badge>
        <h1 className="mt-4 type-section text-text">
          Signature components & tokens
        </h1>
        <p className="mt-3 text-base text-muted">
          Every signature block and restyled control rendered in both light and
          dark themes using only CSS custom properties.
        </p>
      </header>

      <SignatureShowcase
        themeClass="theme-light"
        label="Light"
        layoutPrefix="kit-light"
      />
      <SignatureShowcase
        themeClass="theme-dark"
        label="Dark"
        layoutPrefix="kit-dark"
      />
    </div>
  );
}

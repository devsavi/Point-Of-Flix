"use client";

import { useMemo, useState } from "react";
import { Check, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  getMilestoneSummary,
  getMilestoneSvgPaths,
} from "@/lib/library/milestones";
import type {
  MilestoneProgress,
  MilestoneTier,
} from "@/lib/library/types";
import { cn } from "@/lib/utils";

type BadgeFilter =
  | "all"
  | "watching"
  | "curation"
  | "planning"
  | "discovery"
  | "unlocked"
  | "locked";

const BADGE_FILTERS: Array<{ id: BadgeFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "watching", label: "Watching" },
  { id: "curation", label: "Curation" },
  { id: "planning", label: "Planning" },
  { id: "discovery", label: "Discovery" },
  { id: "unlocked", label: "Unlocked" },
  { id: "locked", label: "In progress" },
];

const TIER_LABEL: Record<MilestoneTier, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
};

const TIER_PILL_STYLE: Record<MilestoneTier, string> = {
  bronze: "bg-[var(--tier-bronze-bg)] text-[var(--tier-bronze)] border-[var(--tier-bronze-ring)]",
  silver: "bg-[var(--tier-silver-bg)] text-[var(--tier-silver)] border-[var(--tier-silver-ring)]",
  gold: "bg-[var(--tier-gold-bg)] text-[var(--tier-gold)] border-[var(--tier-gold-ring)]",
};

const TIER_CARD_STYLE: Record<MilestoneTier, string> = {
  bronze: "border-[var(--tier-bronze-ring)]",
  silver: "border-[var(--tier-silver-ring)]",
  gold: "border-[var(--tier-gold-ring)]",
};

function MilestoneArtwork({
  item,
  state,
  size = 64,
  className,
}: {
  item: Pick<MilestoneProgress, "assetGroup" | "slug" | "name">;
  state: MilestoneTier | "locked";
  size?: number;
  className?: string;
}) {
  const paths = getMilestoneSvgPaths(item.assetGroup, item.slug, state);
  const label = `${item.name} (${state})`;

  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={paths.light}
        alt={label}
        width={size}
        height={size}
        className="block h-full w-full object-contain dark:hidden"
        loading="lazy"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={paths.dark}
        alt={label}
        width={size}
        height={size}
        className="hidden h-full w-full object-contain dark:block"
        loading="lazy"
      />
    </span>
  );
}

function MilestoneCard({
  item,
  variant = "badge",
  onSelect,
}: {
  item: MilestoneProgress;
  variant?: "badge" | "trophy";
  onSelect: (item: MilestoneProgress) => void;
}) {
  const state = item.earnedTier ?? "locked";
  const displayTitle = item.earnedTier
    ? item.tiers[item.earnedLevel - 1]!.label
    : item.name;
  const targetValue = item.nextTier ? item.nextTier.target : item.tiers[2].target;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={cn(
        "group flex w-full flex-col justify-between rounded-[24px] border bg-surface p-5 text-left transition-colors duration-200 hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent",
        item.earnedTier
          ? TIER_CARD_STYLE[item.earnedTier]
          : "border-dashed border-line",
        variant === "trophy" && "sm:p-6",
      )}
    >
      <div className="flex w-full items-start justify-between gap-3">
        <MilestoneArtwork
          item={item}
          state={state}
          size={variant === "trophy" ? 72 : 60}
          className="transition-transform duration-200 group-hover:scale-105"
        />
        {item.earnedTier ? (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
              TIER_PILL_STYLE[item.earnedTier],
            )}
          >
            {TIER_LABEL[item.earnedTier]}
          </span>
        ) : (
          <Badge variant="outline">Locked</Badge>
        )}
      </div>

      <div className="mt-5">
        <h4
          className={cn(
            "font-display leading-tight text-text",
            variant === "trophy" ? "text-2xl" : "text-[22px]",
          )}
        >
          {displayTitle}
        </h4>
        <p className="mt-1.5 type-small text-muted">{item.description}</p>
      </div>

      <div className="mt-4 w-full space-y-2">
        <div className="flex items-center justify-between type-small tabular-nums">
          <span className={item.maxed ? "font-semibold text-text" : "text-muted"}>
            {item.current}/{targetValue} {item.unit}
          </span>
          <span className={item.maxed ? "font-semibold text-[var(--tier-gold)]" : "text-muted"}>
            {item.maxed ? "Maxed" : `${item.progressToNext}%`}
          </span>
        </div>
        <Progress
          value={item.progressToNext}
          indicatorClassName={
            item.earnedTier === "gold"
              ? "bg-[var(--tier-gold)]"
              : item.earnedTier === "silver"
                ? "bg-[var(--tier-silver)]"
                : item.earnedTier === "bronze"
                  ? "bg-[var(--tier-bronze)]"
                  : undefined
          }
        />
      </div>
    </button>
  );
}

export function MilestonesSection({
  milestones,
}: {
  milestones: MilestoneProgress[];
}) {
  const [filter, setFilter] = useState<BadgeFilter>("all");
  const [selected, setSelected] = useState<MilestoneProgress | null>(null);

  const summary = useMemo(() => getMilestoneSummary(milestones), [milestones]);

  const trophies = useMemo(
    () => milestones.filter((m) => m.kind === "trophy"),
    [milestones],
  );
  const bonusTrophies = useMemo(
    () => milestones.filter((m) => m.kind === "bonus"),
    [milestones],
  );
  const badges = useMemo(
    () => milestones.filter((m) => m.kind === "badge"),
    [milestones],
  );

  const filteredBadges = useMemo(() => {
    switch (filter) {
      case "watching":
      case "curation":
      case "planning":
      case "discovery":
        return badges.filter((m) => m.category === filter);
      case "unlocked":
        return badges.filter((m) => m.earnedLevel > 0);
      case "locked":
        return badges.filter((m) => !m.maxed);
      default:
        return badges;
    }
  }, [badges, filter]);

  return (
    <section className="section-gap">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="type-section text-text">Milestones &amp; trophies</h2>
          <p className="mt-2 type-small text-muted">
            Level up each badge through Bronze, Silver, and Gold as your library grows.
          </p>
        </div>
        <Badge variant="surface">
          {summary.unlockedTiers} / {summary.totalTiers} tiers unlocked
        </Badge>
      </div>

      {/* Summary bar */}
      <div className="mt-8 rounded-[24px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {(
              [
                { tier: "bronze", count: summary.bronzeCount },
                { tier: "silver", count: summary.silverCount },
                { tier: "gold", count: summary.goldCount },
              ] as const
            ).map(({ tier, count }) => (
              <span
                key={tier}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tabular-nums",
                  TIER_PILL_STYLE[tier],
                )}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: `var(--tier-${tier})` }}
                  aria-hidden="true"
                />
                {TIER_LABEL[tier]}: {count}
              </span>
            ))}
          </div>
          <span className="type-small font-semibold tabular-nums text-text">
            {summary.percent}% complete
          </span>
        </div>
        <Progress value={summary.percent} className="mt-4 h-2.5" />
      </div>

      {/* Trophy Case */}
      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-2xl text-text">Trophy case</h3>
          <span className="type-small text-muted">
            {trophies.length} signature feats
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trophies.map((item) => (
            <MilestoneCard
              key={item.id}
              item={item}
              variant="trophy"
              onSelect={setSelected}
            />
          ))}
        </div>
      </div>

      {/* Bonus Habit Trophies */}
      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-2xl text-text">Bonus trophies</h3>
          <span className="type-small text-muted">
            Watching habits &amp; specialty runs
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {bonusTrophies.map((item) => (
            <MilestoneCard
              key={item.id}
              item={item}
              variant="badge"
              onSelect={setSelected}
            />
          ))}
        </div>
      </div>

      {/* Filterable Badges Grid */}
      <div className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-2xl text-text">Milestone badges</h3>
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Filter milestone badges"
          >
            {BADGE_FILTERS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-solid text-on-solid"
                      : "border border-line bg-surface text-muted hover:text-text",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredBadges.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            No badges match this filter yet.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBadges.map((item) => (
              <MilestoneCard
                key={item.id}
                item={item}
                variant="badge"
                onSelect={setSelected}
              />
            ))}
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        {selected ? (
          <DialogContent className="max-w-lg rounded-[24px] border-line bg-bg">
            <DialogHeader className="items-center pr-0 pt-2 text-center sm:items-start sm:pr-10 sm:pt-0 sm:text-left">
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <MilestoneArtwork
                  item={selected}
                  state={selected.earnedTier ?? "locked"}
                  size={84}
                />
                <div>
                  <DialogTitle className="font-display text-3xl font-normal text-text">
                    {selected.name}
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-muted">
                    {selected.description}
                  </DialogDescription>
                  {selected.detailHint ? (
                    <p className="mt-2 type-small font-medium text-accent">
                      {selected.detailHint}
                    </p>
                  ) : null}
                </div>
              </div>
            </DialogHeader>

            <div className="mt-4 space-y-2.5">
              {selected.tiers.map((tierSpec) => {
                const unlocked = selected.earnedLevel >= tierSpec.level;
                return (
                  <div
                    key={tierSpec.tier}
                    className={cn(
                      "flex items-center gap-3.5 rounded-[18px] border px-4 py-3",
                      unlocked
                        ? TIER_CARD_STYLE[tierSpec.tier]
                        : "border-dashed border-line bg-surface/60",
                    )}
                  >
                    <MilestoneArtwork
                      item={selected}
                      state={unlocked ? tierSpec.tier : "locked"}
                      size={44}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text">
                        {tierSpec.label}
                      </p>
                      <p className="type-small tabular-nums text-muted">
                        Reach {tierSpec.target} {selected.unit}
                        {!unlocked
                          ? ` (${Math.max(0, tierSpec.target - selected.current)} more)`
                          : ""}
                      </p>
                    </div>
                    {unlocked ? (
                      <span
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-full border",
                          TIER_PILL_STYLE[tierSpec.tier],
                        )}
                        aria-label="Unlocked"
                      >
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    ) : (
                      <span
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line text-muted"
                        aria-label="Locked"
                      >
                        <Lock size={13} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </section>
  );
}

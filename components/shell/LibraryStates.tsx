"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, Inbox, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function PosterGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
      aria-busy="true"
      aria-label="Loading titles"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-[18px] border border-line bg-surface p-2"
        >
          <Skeleton className="aspect-[2/3] w-full rounded-[12px]" />
          <div className="space-y-2 px-1.5 pb-1 pt-3">
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-3 w-1/2 rounded-full" />
            <Skeleton className="mt-3 h-1 w-full rounded-full" />
            <Skeleton className="mt-3 h-10 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="container-reel py-10 md:py-14" aria-busy="true" aria-label="Loading view">
      <Skeleton className="h-14 w-64 rounded-[18px]" />
      <Skeleton className="mt-4 h-5 w-full max-w-md rounded-full" />
      <div className="mt-10">
        <PosterGridSkeleton count={8} />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border border-line bg-surface px-6 py-14 text-center">
      {icon ? (
        <div className="mb-4 flex items-center justify-center">{icon}</div>
      ) : (
        <div className="mb-4 grid h-12 w-12 place-items-center rounded-full border border-line bg-bg text-text">
          <Inbox size={20} strokeWidth={1.7} aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-2xl text-text">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted">{description}</p>
      {actionLabel && actionHref ? (
        <Button asChild className="mt-6">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      ) : actionLabel && onAction ? (
        <Button type="button" onClick={onAction} className="mt-6">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  message = "Something went wrong while loading this view.",
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[24px] border border-status-danger/30 bg-status-danger-bg px-6 py-14 text-center"
    >
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-bg text-status-danger">
        <AlertCircle size={22} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h3 className="font-display text-2xl text-text">Couldn’t load data</h3>
      <p className="mt-2 max-w-md text-sm text-text">{message}</p>
      <Button type="button" onClick={onRetry} className="mt-6">
        <RotateCcw size={16} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

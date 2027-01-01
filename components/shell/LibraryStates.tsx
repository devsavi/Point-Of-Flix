"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, Inbox, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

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

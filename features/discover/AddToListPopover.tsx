"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ListIcon } from "@/components/lists/ListIcon";
import { useLibrary } from "@/lib/library/LibraryContext";
import type { Title } from "@/lib/library/types";
import { cn } from "@/lib/utils";

export function AddToListPopover({
  titleId,
  titleName,
  title,
  fullWidth = false,
}: {
  titleId: string;
  titleName: string;
  title?: Title;
  fullWidth?: boolean;
}) {
  const { snapshot, setTitleInList, upsertTitle } = useLibrary();
  const [open, setOpen] = useState(false);

  if (!snapshot) return null;

  const memberships = new Set(
    snapshot.list_items
      .filter((li) => li.title_id === titleId)
      .map((li) => li.list_id),
  );

  const handleToggle = async (listId: string, listName: string, next: boolean) => {
    if (next && title && !snapshot.titles.some((t) => t.id === title.id)) {
      await upsertTitle(title);
    }
    await setTitleInList(listId, titleId, next);
    toast.success(
      next
        ? `Added “${titleName}” to ${listName}`
        : `Removed “${titleName}” from ${listName}`,
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={memberships.size > 0 ? "outline" : "default"}
          className={cn(fullWidth && "w-full", "h-11")}
        >
          {memberships.size > 0 ? (
            <>
              <Check size={15} strokeWidth={2.2} aria-hidden="true" />
              In {memberships.size} {memberships.size === 1 ? "list" : "lists"}
            </>
          ) : (
            <>
              <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
              Add to list
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-72 max-w-[calc(100vw-1.5rem)]">
        <p className="text-sm font-semibold text-text">Save to lists</p>
        <p className="mt-0.5 type-small text-muted truncate">{titleName}</p>
        <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto">
          {snapshot.watchlists.length === 0 ? (
            <div className="py-4 text-center">
              <p className="type-small text-muted">
                No lists yet.{" "}
                <Link
                  href="/lists"
                  onClick={() => setOpen(false)}
                  className="font-medium text-text underline underline-offset-4 hover:text-accent"
                >
                  Create one in Lists
                </Link>
                .
              </p>
            </div>
          ) : (
            snapshot.watchlists.map((list) => {
              const checked = memberships.has(list.id);
              const checkboxId = `atl-${titleId}-${list.id}`;
              return (
                <label
                  key={list.id}
                  htmlFor={checkboxId}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[12px] border border-transparent px-2.5 py-2 transition-colors hover:border-line hover:bg-surface"
                >
                  <Checkbox
                    id={checkboxId}
                    checked={checked}
                    onCheckedChange={(value) =>
                      void handleToggle(list.id, list.name, value === true)
                    }
                  />
                  <span
                    aria-hidden="true"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-bg"
                  >
                    <ListIcon
                      icon={list.emoji}
                      color={list.color}
                      className="h-6 w-7"
                    />
                  </span>
                  <span className="truncate text-sm font-medium text-text">
                    {list.name}
                  </span>
                </label>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

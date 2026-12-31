"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { listSwatchClassName } from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import { cn } from "@/lib/utils";

export function AddToListPopover({
  titleId,
  titleName,
  fullWidth = false,
}: {
  titleId: string;
  titleName: string;
  fullWidth?: boolean;
}) {
  const { snapshot, setTitleInList } = useLibrary();
  const [open, setOpen] = useState(false);

  if (!snapshot) return null;

  const memberships = new Set(
    snapshot.list_items
      .filter((li) => li.title_id === titleId)
      .map((li) => li.list_id),
  );

  const handleToggle = async (listId: string, listName: string, next: boolean) => {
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
      <PopoverContent align="center" className="w-72">
        <p className="text-sm font-semibold text-text">Save to lists</p>
        <p className="mt-0.5 type-small text-muted truncate">{titleName}</p>
        <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto">
          {snapshot.watchlists.length === 0 ? (
            <p className="py-4 text-center type-small text-muted">
              No lists yet. Create one in Lists.
            </p>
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
                    className={cn(
                      listSwatchClassName(list.color),
                      "grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm",
                    )}
                  >
                    {list.emoji}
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

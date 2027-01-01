"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_LIST_ICON,
  LIST_ICON_OPTIONS,
  ListIcon,
  resolveListIconKey,
} from "@/components/lists/ListIcon";
import {
  LIST_COLOR_OPTIONS,
  listAccentClassName,
  listSwatchClassName,
} from "@/lib/library/art";
import { useLibrary } from "@/lib/library/LibraryContext";
import type { ListColorKey, Watchlist } from "@/lib/library/types";
import { cn } from "@/lib/utils";

export function ListFormDialog({
  open,
  onOpenChange,
  editingList,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  editingList?: Watchlist | null;
}) {
  const { createWatchlist, updateWatchlist } = useLibrary();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<ListColorKey>("violet");
  const [emoji, setEmoji] = useState<string>(DEFAULT_LIST_ICON);

  useEffect(() => {
    if (!open) return;
    if (editingList) {
      setName(editingList.name);
      setDescription(editingList.description);
      setColor(editingList.color);
      setEmoji(resolveListIconKey(editingList.emoji));
    } else {
      setName("");
      setDescription("");
      setColor("violet");
      setEmoji(DEFAULT_LIST_ICON);
    }
  }, [open, editingList]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    if (editingList) {
      await updateWatchlist(editingList.id, { name, description, color, emoji });
      toast.success(`Updated “${name.trim()}”`);
    } else {
      await createWatchlist({ name, description, color, emoji });
      toast.success(`Created “${name.trim()}”`);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editingList ? "Edit list" : "Create a list"}</DialogTitle>
          <DialogDescription>
            Group movies and series by mood, season, or deadline.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="list-name">Name</Label>
            <Input
              id="list-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Weekend sci-fi"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="list-description">Description</Label>
            <Textarea
              id="list-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What ties these titles together?"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-text">Color</legend>
            <div className="flex flex-wrap gap-2">
              {LIST_COLOR_OPTIONS.map((opt) => {
                const selected = color === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setColor(opt.key)}
                    className={cn(
                      "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors",
                      selected
                        ? "border-text bg-surface text-text"
                        : "border-line bg-bg text-muted hover:text-text",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        listSwatchClassName(opt.key),
                        "h-4 w-4 rounded-full",
                      )}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className={cn("space-y-2", listAccentClassName(color))}>
            <legend className="text-sm font-medium text-text">Icon</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {LIST_ICON_OPTIONS.map((item) => {
                const selected = emoji === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Choose ${item.label} icon`}
                    title={item.label}
                    onClick={() => setEmoji(item.key)}
                    className={cn(
                      "grid h-12 place-items-center rounded-[12px] border p-1.5 transition-colors",
                      selected
                        ? "border-text bg-bg shadow-sm"
                        : "border-line bg-bg/60 hover:border-muted hover:bg-bg",
                    )}
                  >
                    <ListIcon icon={item.key} className="h-9 w-11" />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              {editingList ? "Save changes" : "Create list"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

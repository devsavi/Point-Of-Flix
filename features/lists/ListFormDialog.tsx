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
  LIST_COLOR_OPTIONS,
  LIST_EMOJI_OPTIONS,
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
  const [emoji, setEmoji] = useState("🎬");

  useEffect(() => {
    if (!open) return;
    if (editingList) {
      setName(editingList.name);
      setDescription(editingList.description);
      setColor(editingList.color);
      setEmoji(editingList.emoji);
    } else {
      setName("");
      setDescription("");
      setColor("violet");
      setEmoji("🎬");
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

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-text">Emoji</legend>
            <div className="flex flex-wrap gap-2">
              {LIST_EMOJI_OPTIONS.map((item) => {
                const selected = emoji === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Choose emoji ${item}`}
                    onClick={() => setEmoji(item)}
                    className={cn(
                      "grid h-11 w-11 place-items-center rounded-full border text-lg transition-colors",
                      selected
                        ? "border-accent bg-tint"
                        : "border-line bg-surface hover:border-muted",
                    )}
                  >
                    {item}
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

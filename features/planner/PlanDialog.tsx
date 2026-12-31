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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLibrary } from "@/lib/library/LibraryContext";
import type { Plan, WeekdayIndex } from "@/lib/library/types";
import { cn, toIsoDate } from "@/lib/utils";

const DAY_BUTTONS: readonly { day: WeekdayIndex; short: string; label: string }[] = [
  { day: 1, short: "Mon", label: "Monday" },
  { day: 2, short: "Tue", label: "Tuesday" },
  { day: 3, short: "Wed", label: "Wednesday" },
  { day: 4, short: "Thu", label: "Thursday" },
  { day: 5, short: "Fri", label: "Friday" },
  { day: 6, short: "Sat", label: "Saturday" },
  { day: 0, short: "Sun", label: "Sunday" },
];

export function PlanDialog({
  open,
  onOpenChange,
  editingPlan,
  defaultTargetType = "list",
  defaultTargetId,
  defaultLabel = "",
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  editingPlan?: Plan | null;
  defaultTargetType?: "list" | "title";
  defaultTargetId?: string;
  defaultLabel?: string;
}) {
  const { snapshot, createPlan, updatePlan } = useLibrary();

  const [label, setLabel] = useState("");
  const [targetType, setTargetType] = useState<"list" | "title">(defaultTargetType);
  const [targetId, setTargetId] = useState("");
  const [startDate, setStartDate] = useState(toIsoDate(new Date()));
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return toIsoDate(d);
  });
  const [watchDays, setWatchDays] = useState<WeekdayIndex[]>([1, 3, 5, 0]);

  useEffect(() => {
    if (!open || !snapshot) return;
    if (editingPlan) {
      setLabel(editingPlan.label);
      setTargetType(editingPlan.target_type);
      setTargetId(editingPlan.target_id);
      setStartDate(editingPlan.start_date);
      setDeadline(editingPlan.deadline);
      setWatchDays(editingPlan.watch_days);
    } else {
      const nextType = defaultTargetType;
      const fallbackId =
        defaultTargetId ??
        (nextType === "list"
          ? snapshot.watchlists[0]?.id ?? ""
          : snapshot.titles[0]?.id ?? "");
      setTargetType(nextType);
      setTargetId(fallbackId);
      setLabel(defaultLabel);
      setStartDate(toIsoDate(new Date()));
      const d = new Date();
      d.setDate(d.getDate() + 14);
      setDeadline(toIsoDate(d));
      setWatchDays([1, 3, 5, 0]);
    }
  }, [
    open,
    editingPlan,
    defaultTargetType,
    defaultTargetId,
    defaultLabel,
    snapshot,
  ]);

  if (!snapshot) return null;

  const toggleDay = (day: WeekdayIndex) => {
    setWatchDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day],
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!targetId) return;
    const finalLabel =
      label.trim() ||
      (targetType === "list"
        ? snapshot.watchlists.find((l) => l.id === targetId)?.name ?? "Watch plan"
        : snapshot.titles.find((t) => t.id === targetId)?.name ?? "Watch plan");

    if (deadline < startDate) {
      toast.error("Deadline must be on or after the start date.");
      return;
    }

    if (editingPlan) {
      await updatePlan(editingPlan.id, {
        label: finalLabel,
        target_type: targetType,
        target_id: targetId,
        start_date: startDate,
        deadline,
        watch_days: watchDays,
      });
      toast.success("Plan updated");
    } else {
      await createPlan({
        label: finalLabel,
        target_type: targetType,
        target_id: targetId,
        start_date: startDate,
        deadline,
        watch_days: watchDays,
      });
      toast.success("Plan created");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editingPlan ? "Edit watch plan" : "Set a deadline"}
          </DialogTitle>
          <DialogDescription>
            Choose a start date, deadline, and which days you usually watch.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-label">Plan name</Label>
            <Input
              id="plan-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="e.g. Finish Noir list by June"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="plan-type">Plan for</Label>
              <Select
                value={targetType}
                onValueChange={(value) => {
                  const next = value as "list" | "title";
                  setTargetType(next);
                  setTargetId(
                    next === "list"
                      ? snapshot.watchlists[0]?.id ?? ""
                      : snapshot.titles[0]?.id ?? "",
                  );
                }}
              >
                <SelectTrigger id="plan-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="list">Watchlist</SelectItem>
                  <SelectItem value="title">Single title</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plan-target">Target</Label>
              <Select value={targetId} onValueChange={setTargetId}>
                <SelectTrigger id="plan-target">
                  <SelectValue placeholder="Choose target" />
                </SelectTrigger>
                <SelectContent>
                  {targetType === "list"
                    ? snapshot.watchlists.map((list) => (
                        <SelectItem key={list.id} value={list.id}>
                          {list.emoji} {list.name}
                        </SelectItem>
                      ))
                    : snapshot.titles.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="plan-start">Start date</Label>
              <Input
                id="plan-start"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-deadline">Deadline</Label>
              <Input
                id="plan-deadline"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                required
              />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-text">Watch days</legend>
            <div className="flex flex-wrap gap-2">
              {DAY_BUTTONS.map(({ day, short, label: full }) => {
                const selected = watchDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={full}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "min-h-[44px] min-w-[48px] rounded-full border px-3 text-sm font-medium transition-colors",
                      selected
                        ? "border-transparent bg-solid text-on-solid"
                        : "border-line bg-surface text-text hover:border-muted",
                    )}
                  >
                    {short}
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
            <Button type="submit">
              {editingPlan ? "Save changes" : "Save plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

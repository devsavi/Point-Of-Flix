"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shell/LibraryStates";
import { SplashScreen } from "@/components/shell/SplashScreen";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_SLUG } from "@/lib/brand";
import { useLibrary } from "@/lib/library/LibraryContext";
import type { LibraryCounts } from "@/lib/library/types";
import { cn, pluralize } from "@/lib/utils";

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const {
    snapshot,
    loading,
    error,
    reload,
    exportData,
    importData,
    resetData,
    getCounts,
  } = useLibrary();

  const [mounted, setMounted] = useState(false);
  const [counts, setCounts] = useState<LibraryCounts | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!snapshot) return;
    void getCounts().then(setCounts);
  }, [snapshot, getCounts]);

  if (loading) return <SplashScreen />;
  if (error || !snapshot) {
    return (
      <div className="container-reel py-14">
        <ErrorState
          message={error ?? "Could not load settings."}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  const handleExport = async () => {
    const json = await exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${APP_SLUG}-library-backup.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Exported library JSON");
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      await importData(text);
      toast.success(`Imported data from ${file.name}`);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Could not import this file.",
      );
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleReset = async () => {
    await resetData();
    toast.success("All user data cleared");
  };

  const deleteSummary = counts
    ? `${pluralize(counts.watchlists, "list")}, ${pluralize(counts.watch_events, "watch event")}, ${pluralize(counts.plans, "plan")}, ${pluralize(counts.notes, "note")}, and ${pluralize(counts.favorites, "favorite")}`
    : "all custom lists, watch events, plans, notes, and favorites";

  return (
    <div className="container-reel py-10 md:py-14">
      <header className="max-w-2xl">
        <h1 className="type-section text-text">Settings</h1>
        <p className="mt-3 text-base text-muted">
          Choose your theme, back up your library as JSON, import a previous
          export, or reset local changes.
        </p>
      </header>

      <div className="mt-10 space-y-6">
        {/* Theme */}
        <section className="rounded-[24px] border border-line bg-surface p-6">
          <h2 className="font-display text-2xl text-text">Appearance</h2>
          <p className="mt-1 text-sm text-muted">
            Match your system preference or lock light or dark theme with zero
            flash on load.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                { key: "system", label: "System", icon: Monitor },
                { key: "light", label: "Light", icon: Sun },
                { key: "dark", label: "Dark", icon: Moon },
              ] as const
            ).map(({ key, label, icon: Icon }) => {
              const active = mounted && theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(key)}
                  className={cn(
                    "flex min-h-[56px] items-center justify-center gap-2.5 rounded-[18px] border px-4 text-sm font-medium transition-colors",
                    active
                      ? "border-transparent bg-solid text-on-solid"
                      : "border-line bg-bg text-text hover:border-muted",
                  )}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Export / Import */}
        <section className="rounded-[24px] border border-line bg-surface p-6">
          <h2 className="font-display text-2xl text-text">
            Export & import data
          </h2>
          <p className="mt-1 text-sm text-muted">
            Your library is stored locally in your browser using IndexedDB.
            Export a JSON backup anytime to move or restore your data.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="button" onClick={() => void handleExport()}>
              <Download size={16} aria-hidden="true" />
              Export JSON
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={(event) => void handleFileChange(event)}
              className="hidden"
              aria-label="Choose JSON backup file to import"
            />
          </div>

          {importError ? (
            <p
              role="alert"
              className="mt-4 rounded-[14px] bg-status-danger-bg px-4 py-3 text-sm text-status-danger"
            >
              {importError}
            </p>
          ) : null}

          {counts ? (
            <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-5 sm:grid-cols-4">
              {[
                { label: "Lists", value: counts.watchlists },
                { label: "Watch events", value: counts.watch_events },
                { label: "Plans", value: counts.plans },
                { label: "Notes", value: counts.notes },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="type-small text-muted">{row.label}</dt>
                  <dd className="font-display text-2xl tabular-nums text-text">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </section>

        {/* Reset with named deletion confirmation */}
        <section className="rounded-[24px] border border-status-danger/30 bg-status-danger-bg p-6">
          <h2 className="font-display text-2xl text-text">Reset library</h2>
          <p className="mt-1 text-sm text-text">
            Clear all of your watchlists, progress, watch events, plans, notes,
            and favorites to return {APP_NAME} to a clean initial state.
          </p>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive" className="mt-5">
                <RotateCcw size={16} aria-hidden="true" />
                Reset all data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset your {APP_NAME} library?</AlertDialogTitle>
                <AlertDialogDescription>
                  Confirming will permanently delete your current{" "}
                  <strong className="font-semibold text-text">
                    {deleteSummary}
                  </strong>{" "}
                  and return the app to its empty initial state. Export a JSON
                  backup first if you want to keep your changes.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => void handleReset()}>
                  Delete & reset library
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </div>
    </div>
  );
}

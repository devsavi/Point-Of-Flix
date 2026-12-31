"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentIcon = !mounted ? (
    <Sun size={18} strokeWidth={1.8} aria-hidden="true" />
  ) : resolvedTheme === "dark" ? (
    <Moon size={18} strokeWidth={1.8} aria-hidden="true" />
  ) : (
    <Sun size={18} strokeWidth={1.8} aria-hidden="true" />
  );

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Change color theme"
          className={cn(
            "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface",
            className,
          )}
        >
          {currentIcon}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        <DropdownMenuItem
          onClick={() => setTheme("light")}
          className="flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <Sun size={15} aria-hidden="true" />
            Light
          </span>
          {mounted && theme === "light" ? (
            <span className="type-small text-accent font-medium">Active</span>
          ) : null}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("dark")}
          className="flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <Moon size={15} aria-hidden="true" />
            Dark
          </span>
          {mounted && theme === "dark" ? (
            <span className="type-small text-accent font-medium">Active</span>
          ) : null}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("system")}
          className="flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <Monitor size={15} aria-hidden="true" />
            System
          </span>
          {mounted && theme === "system" ? (
            <span className="type-small text-accent font-medium">Active</span>
          ) : null}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

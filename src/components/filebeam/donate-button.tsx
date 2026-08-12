"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const DONATE_URL = "https://buymeacoffee.com/jeffreyscof";

export function DonateButton({ className }: { className?: string }) {
  return (
    <a
      href={DONATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Donate"
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border border-rose-200 bg-background px-3 text-xs font-medium text-rose-600 shadow-xs transition-colors",
        "hover:bg-rose-50 hover:text-rose-700",
        "dark:border-rose-500/30 dark:bg-input/30 dark:text-rose-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300",
        className,
      )}
    >
      <Heart className="size-3.5" />
      <span className="hidden sm:inline">Donate</span>
    </a>
  );
}

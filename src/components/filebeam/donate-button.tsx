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
        "inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-500 sm:h-7 sm:gap-1.5 sm:px-3 sm:text-xs sm:font-medium sm:text-rose-600 sm:hover:bg-rose-500/10 dark:sm:text-rose-400",
        className,
      )}
    >
      <Heart className="size-4 sm:size-3.5" />
      <span className="hidden sm:inline">Donate</span>
    </a>
  );
}

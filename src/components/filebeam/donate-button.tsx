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
        "inline-flex h-7 items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-400",
        className,
      )}
    >
      <Heart className="size-3.5" />
      Donate
    </a>
  );
}

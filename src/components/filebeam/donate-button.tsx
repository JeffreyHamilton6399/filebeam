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
        "inline-flex h-7 items-center gap-1.5 px-2 text-xs font-normal text-muted-foreground transition-colors",
        "hover:text-foreground",
        className,
      )}
    >
      <Heart className="size-3.5" />
      <span className="hidden sm:inline">Donate</span>
    </a>
  );
}

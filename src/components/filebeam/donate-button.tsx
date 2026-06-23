"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const DONATE_URL = "https://buymeacoffee.com/jeffreyscof";

export function DonateButton({ className }: { className?: string }) {
  return (
    <a
      href={DONATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium",
        "text-rose-600 hover:bg-rose-500/10 dark:text-rose-400 transition-colors",
        className,
      )}
    >
      <Heart className="size-3.5" />
      Donate
    </a>
  );
}

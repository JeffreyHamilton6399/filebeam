"use client";

import { Upload, Download } from "lucide-react";
import { cn } from "@/lib/utils";

export type Mode = "send" | "receive";

export function ModeToggle({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (m: Mode) => void;
}) {
  return (
    <div className="flex shrink-0 justify-center px-4 pt-3">
      <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
        <button
          type="button"
          onClick={() => onChange("send")}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
            mode === "send"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Upload className="size-3.5" />
          Send
        </button>
        <button
          type="button"
          onClick={() => onChange("receive")}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
            mode === "receive"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Download className="size-3.5" />
          Receive
        </button>
      </div>
    </div>
  );
}

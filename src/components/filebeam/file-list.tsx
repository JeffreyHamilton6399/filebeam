"use client";

import * as React from "react";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/filebeam/format";
import { FileTypeIcon } from "./file-icon";
import type { FileTransferItem } from "@/lib/filebeam/types";

export function FileList({
  items,
  showProgress = false,
  className,
}: {
  items: FileTransferItem[];
  showProgress?: boolean;
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-col gap-1.5", className)}>
      {items.map((it) => {
        const pct =
          it.meta.size > 0
            ? Math.min(100, Math.round((it.bytesTransferred / it.meta.size) * 100))
            : it.status === "done"
              ? 100
              : 0;
        return (
          <li
            key={it.meta.id}
            className="flex items-center gap-3 rounded-md border bg-card px-3 py-2"
          >
            <FileTypeIcon name={it.meta.name} type={it.meta.type} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {it.meta.name}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {formatBytes(it.meta.size)}
                </span>
              </div>
              {showProgress && (
                <div className="flex items-center gap-2">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-150",
                        it.status === "error"
                          ? "bg-rose-500"
                          : it.status === "done"
                            ? "bg-emerald-500"
                            : "bg-emerald-500",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {pct}%
                  </span>
                </div>
              )}
            </div>
            {showProgress && (
              <StatusIcon status={it.status} className="size-4 shrink-0" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function StatusIcon({
  status,
  className,
}: {
  status: FileTransferItem["status"];
  className?: string;
}) {
  if (status === "done")
    return <Check className={cn(className, "text-emerald-500")} />;
  if (status === "error")
    return <AlertCircle className={cn(className, "text-rose-500")} />;
  if (status === "in-progress")
    return (
      <Loader2 className={cn(className, "animate-spin text-emerald-500")} />
    );
  return null;
}

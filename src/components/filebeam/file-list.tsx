"use client";

import * as React from "react";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/filebeam/format";
import { FileTypeIcon } from "./file-icon";
import type { FileTransferItem } from "@/lib/filebeam/types";

const StatusIcon = React.memo(function StatusIcon({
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
    return <Loader2 className={cn(className, "animate-spin text-emerald-500")} />;
  return null;
});

/** A single file row. Memoized so progress ticks only re-render changed rows. */
const FileRow = React.memo(function FileRow({
  item,
  showProgress,
}: {
  item: FileTransferItem;
  showProgress: boolean;
}) {
  const pct =
    item.meta.size > 0
      ? Math.min(100, Math.round((item.bytesTransferred / item.meta.size) * 100))
      : item.status === "done"
        ? 100
        : 0;
  return (
    <li className="flex items-center gap-3 rounded-md border bg-card px-3 py-2">
      <FileTypeIcon name={item.meta.name} type={item.meta.type} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{item.meta.name}</span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            {formatBytes(item.meta.size)}
          </span>
        </div>
        {showProgress && (
          <div className="flex items-center gap-2">
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-150",
                  item.status === "error" ? "bg-rose-500" : "bg-emerald-500",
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
      {showProgress && <StatusIcon status={item.status} className="size-4 shrink-0" />}
    </li>
  );
});

export const FileList = React.memo(function FileList({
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
      {items.map((it) => (
        <FileRow key={it.meta.id} item={it} showProgress={showProgress} />
      ))}
    </ul>
  );
});

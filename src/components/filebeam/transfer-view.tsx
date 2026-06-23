"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { formatBytes, formatSpeed, formatEta } from "@/lib/filebeam/format";
import { FileList } from "./file-list";
import type { TransferStats, FileTransferItem } from "@/lib/filebeam/types";

export const TransferView = React.memo(function TransferView({
  stats,
  files,
  connectedLabel = "Connected",
  className,
}: {
  stats: TransferStats | null;
  files: FileTransferItem[];
  connectedLabel?: string;
  className?: string;
}) {
  const pct = stats ? Math.round(stats.fraction * 100) : 0;
  return (
    <div className={cn("flex w-full flex-col gap-4", className)}>
      <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
        {connectedLabel}
      </div>

      <div className="space-y-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-150 will-change-[width]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
          <span className="font-medium text-foreground">{pct}%</span>
          <span>
            {stats ? formatBytes(stats.bytesTransferred) : "0 B"}
            <span className="text-muted-foreground/50"> / </span>
            {stats ? formatBytes(stats.totalBytes) : "0 B"}
          </span>
          <span>{stats ? formatSpeed(stats.speedBps) : "—"}</span>
          <span>
            {stats && Number.isFinite(stats.etaSeconds)
              ? formatEta(stats.etaSeconds)
              : "—"}
          </span>
        </div>
      </div>

      <FileList
        items={files}
        showProgress
        className="max-h-[40vh] overflow-y-auto pr-1"
      />
    </div>
  );
});

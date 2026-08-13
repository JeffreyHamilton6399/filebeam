"use client";

import * as React from "react";
import {
  Upload,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/filebeam/format";
import { useSender } from "@/hooks/use-sender";
import { CodeDisplay } from "./code-display";
import { FileList } from "./file-list";
import { TransferView } from "./transfer-view";
import { FileTypeIcon } from "./file-icon";

const ONE_GB = 1024 * 1024 * 1024;

export function SendFlow() {
  const { state, start, cancel, sendMore } = useSender();
  const [selected, setSelected] = React.useState<File[]>([]);
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const totalSize = selected.reduce((s, f) => s + f.size, 0);

  const addFiles = (files: FileList | null | File[]) => {
    if (!files) return;
    const incoming = Array.from(files);
    setSelected((prev) => {
      // De-dupe by name+size+lastModified.
      const map = new Map<string, File>();
      for (const f of [...prev, ...incoming]) {
        map.set(`${f.name}|${f.size}|${f.lastModified}`, f);
      }
      return Array.from(map.values());
    });
  };

  const removeFile = (idx: number) => {
    setSelected((prev) => prev.filter((_, i) => i !== idx));
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const generate = () => {
    if (!selected.length) return;
    void start(selected);
  };

  // ---- Phase rendering ----
  if (state.phase === "select") {
    return (
      <div className="flex h-full w-full overflow-y-auto px-4 py-6">
        <div className="m-auto flex w-full shrink-0 flex-col items-center gap-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "group mx-auto flex min-h-[300px] w-full max-w-md cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
              dragging
                ? "border-emerald-500 bg-emerald-500/5"
                : "border-border hover:border-emerald-500/50 hover:bg-accent/50",
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground transition-colors group-hover:text-foreground">
              <Upload className="size-6" />
            </span>
            <p className="text-base font-semibold tracking-tight">Drop files</p>
            <p className="max-w-[34ch] text-sm text-muted-foreground">
              Send device to device — encrypted, peer to peer, never stored.
            </p>
            <p className="text-xs text-muted-foreground/70">or click to browse</p>
            <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="size-3.5 text-emerald-500" />
              Encrypted · No sign-up · 100% free
            </span>
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {selected.length > 0 && (
            <div className="flex w-full max-w-md flex-col gap-2">
              <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
                <span>
                  {selected.length} file{selected.length !== 1 ? "s" : ""}
                </span>
                <span className="tabular-nums">{formatBytes(totalSize)}</span>
              </div>
              <ul className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
                {selected.map((f, i) => (
                  <li
                    key={`${f.name}-${i}`}
                    className="flex items-center gap-3 rounded-md border bg-card px-3 py-2"
                  >
                    <FileTypeIcon name={f.name} type={f.type} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{f.name}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatBytes(f.size)}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(i);
                      }}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {totalSize > ONE_GB && (
            <div className="flex w-full max-w-md items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>
                Large transfer ({formatBytes(totalSize)}). Keep both devices
                awake and on a stable connection.
              </span>
            </div>
          )}

          <Button
            onClick={generate}
            disabled={!selected.length}
            className="h-11 w-full max-w-md bg-emerald-500 text-white shadow-xs hover:bg-emerald-600"
          >
            Generate code
          </Button>
        </div>
      </div>
    );
  }

  if (state.phase === "waiting") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-4 py-6">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="size-5 animate-spin text-emerald-500" />
          <h2 className="text-lg font-medium">Waiting for receiver</h2>
          <p className="text-sm text-muted-foreground">
            Enter this code on another device.
          </p>
        </div>
        <CodeDisplay code={state.code ?? ""} waiting />
        <Button variant="ghost" onClick={cancel} className="text-muted-foreground">
          Cancel
        </Button>
      </div>
    );
  }

  if (state.phase === "connected") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <Loader2 className="size-6 animate-spin text-emerald-500" />
        <div className="text-center">
          <h2 className="text-lg font-medium">Receiver connected</h2>
          <p className="text-sm text-muted-foreground">
            Waiting for acceptance…
          </p>
        </div>
        <Button variant="ghost" onClick={cancel} className="text-muted-foreground">
          Cancel
        </Button>
      </div>
    );
  }

  if (state.phase === "transferring") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <div className="w-full max-w-md">
          <h2 className="mb-3 text-lg font-medium">Transferring</h2>
          <TransferView
            stats={state.stats}
            files={state.files}
            connectedLabel="Connected to receiver"
          />
        </div>
        <Button variant="ghost" onClick={cancel} className="text-muted-foreground">
          Cancel
        </Button>
      </div>
    );
  }

  if (state.phase === "done") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <div className="flex flex-col items-center gap-2">
          <CheckCircle2 className="size-12 text-emerald-500" />
          <h2 className="text-lg font-medium">Transfer complete</h2>
          <p className="text-sm text-muted-foreground">
            {state.files.length} file{state.files.length !== 1 ? "s" : ""} sent
          </p>
        </div>
        <div className="w-full max-w-md">
          <FileList items={state.files} className="max-h-48 overflow-y-auto pr-1" />
        </div>
        <Button variant="ghost" onClick={sendMore} className="gap-2">
          <Plus className="size-4" />
          Send more
        </Button>
      </div>
    );
  }

  // error
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
      <AlertTriangle className="size-10 text-rose-500" />
      <div className="text-center">
        <h2 className="text-lg font-medium">Transfer failed</h2>
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
          {state.error ?? "Something went wrong."}
        </p>
      </div>
      <Button variant="ghost" onClick={sendMore} className="gap-2">
        <Plus className="size-4" />
        Try again
      </Button>
    </div>
  );
}

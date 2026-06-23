"use client";

import * as React from "react";
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Download,
  HardDriveDownload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/filebeam/format";
import { useReceiver, type ReceivedFile } from "@/hooks/use-receiver";
import { CodeInput } from "./code-input";
import { LazyQrScanner } from "./lazy-qr-scanner";
import { FileList } from "./file-list";
import { TransferView } from "./transfer-view";
import { FileTypeIcon } from "./file-icon";

export function ReceiveFlow({ initialCode }: { initialCode?: string }) {
  const { state, received, enterCode, accept, decline, cancel, receiveMore } =
    useReceiver();
  const [scannerOpen, setScannerOpen] = React.useState(false);
  const autoSubmittedRef = React.useRef(false);

  // Auto-submit when arriving via a ?code= link (e.g. scanned QR).
  React.useEffect(() => {
    if (initialCode && /^\d{6}$/.test(initialCode) && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      enterCode(initialCode);
    }
  }, [initialCode, enterCode]);

  if (state.phase === "enter") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-4 py-6">
        <div className="flex flex-col items-center gap-1.5 text-center">
          <h2 className="text-lg font-medium">Enter the code</h2>
          <p className="text-sm text-muted-foreground">
            Type the 6-digit code from the sending device.
          </p>
        </div>
        <div className="w-full max-w-sm">
          <CodeInput
            onSubmit={enterCode}
            onScan={() => setScannerOpen(true)}
            disabled={scannerOpen}
          />
        </div>
        {state.error && (
          <p className="text-sm text-rose-500">{state.error}</p>
        )}
        {scannerOpen && (
          <LazyQrScanner
            onCode={(code) => {
              setScannerOpen(false);
              enterCode(code);
            }}
            onClose={() => setScannerOpen(false)}
          />
        )}
      </div>
    );
  }

  if (state.phase === "connecting") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <Loader2 className="size-6 animate-spin text-emerald-500" />
        <div className="text-center">
          <h2 className="text-lg font-medium">Connecting to sender…</h2>
          <p className="text-sm text-muted-foreground">
            Code {state.code} · establishing a direct connection.
          </p>
        </div>
        <Button variant="ghost" onClick={cancel} className="text-muted-foreground">
          Cancel
        </Button>
      </div>
    );
  }

  if (state.phase === "preview") {
    const total = state.files.reduce((s, f) => s + f.meta.size, 0);
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <div className="flex w-full max-w-md flex-col gap-3">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h2 className="text-lg font-medium">Incoming files</h2>
            <p className="text-sm text-muted-foreground">
              {state.files.length} file{state.files.length !== 1 ? "s" : ""} ·{" "}
              {formatBytes(total)}
            </p>
          </div>
          <FileList
            items={state.files}
            className="max-h-48 overflow-y-auto pr-1"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={accept}
              className="h-11 flex-1 bg-emerald-500 text-white shadow-xs hover:bg-emerald-600"
            >
              Accept
            </Button>
            <Button
              variant="ghost"
              onClick={decline}
              className="h-11 flex-1 gap-2 text-muted-foreground"
            >
              Decline
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (state.phase === "receiving") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
        <div className="w-full max-w-md">
          <h2 className="mb-3 text-lg font-medium">Receiving</h2>
          <TransferView
            stats={state.stats}
            files={state.files}
            connectedLabel="Connected to sender"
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
          <h2 className="text-lg font-medium">All files received!</h2>
          <p className="text-sm text-muted-foreground">
            {received.length} file{received.length !== 1 ? "s" : ""} saved.
          </p>
        </div>
        <div className="w-full max-w-md">
          <ReceivedList files={received} />
        </div>
        <Button variant="ghost" onClick={receiveMore} className="gap-2">
          <Plus className="size-4" />
          Receive more
        </Button>
      </div>
    );
  }

  // error
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-6">
      <AlertTriangle className="size-10 text-rose-500" />
      <div className="text-center">
        <h2 className="text-lg font-medium">Couldn’t receive</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {state.error ?? "Something went wrong."}
        </p>
      </div>
      <Button variant="ghost" onClick={receiveMore} className="gap-2">
        <Plus className="size-4" />
        Try again
      </Button>
    </div>
  );
}

function ReceivedList({ files }: { files: ReceivedFile[] }) {
  return (
    <ul className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
      {files.map((f, i) => (
        <li
          key={`${f.meta.id}-${i}`}
          className="flex items-center gap-3 rounded-md border bg-card px-3 py-2"
        >
          <FileTypeIcon name={f.meta.name} type={f.meta.type} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{f.meta.name}</span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              {f.savedToDisk ? (
                <>
                  <HardDriveDownload className="size-3" /> Saved to disk
                </>
              ) : (
                <>
                  <Download className="size-3" /> {formatBytes(f.meta.size)}
                </>
              )}
            </span>
          </div>
          {f.url && (
            <Button asChild variant="ghost" size="sm" className="h-8 gap-1.5">
              <a href={f.url} download={f.meta.name}>
                <Download className="size-3.5" />
                Save
              </a>
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

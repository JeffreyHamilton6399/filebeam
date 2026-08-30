"use client";

import { Upload, Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Landing({
  onSend,
  onReceive,
}: {
  onSend: () => void;
  onReceive: () => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-10 px-4 py-8">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Beam files between devices
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Open on both devices, enter a 6-digit code, files go directly,
          device to device.
        </p>
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        <Button
          onClick={onSend}
          className="h-24 flex-col gap-2 bg-foreground text-background shadow-xs hover:bg-foreground/90"
        >
          <Upload className="size-5" />
          <span className="text-base font-medium">Send</span>
        </Button>
        <Button
          onClick={onReceive}
          className="h-24 flex-col gap-2 border border-border bg-muted text-foreground shadow-xs hover:bg-muted"
        >
          <Download className="size-5" />
          <span className="text-base font-medium">Receive</span>
        </Button>
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>Any file type</span>
          <span className="text-muted-foreground/40">·</span>
          <span>Any size</span>
          <span className="text-muted-foreground/40">·</span>
          <span>Nothing to sign up for</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs text-foreground">
          <ShieldCheck className="size-3.5" />
          Files go direct, device to device
        </div>
      </div>
    </div>
  );
}

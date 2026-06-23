"use client";

import * as React from "react";
import { Upload, Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Landing({
  onSend,
  onReceive,
}: {
  onSend: () => void;
  onReceive: () => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-8 px-4 py-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Beam files between devices
        </h1>
        <p className="max-w-md text-sm text-muted-foreground sm:text-base">
          Open FileBeam on both devices, enter a 6-digit code, and files beam
          directly — device to device.
        </p>
      </div>

      <div className="grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
        <Button
          onClick={onSend}
          className="h-20 flex-col gap-1.5 bg-emerald-500 text-white shadow-xs hover:bg-emerald-600"
        >
          <Upload className="size-5" />
          <span className="text-base font-medium">Send files</span>
        </Button>
        <Button
          onClick={onReceive}
          variant="outline"
          className="h-20 flex-col gap-1.5"
        >
          <Download className="size-5" />
          <span className="text-base font-medium">Receive files</span>
        </Button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>No uploads</span>
          <Dot />
          <span>No sign-up</span>
          <Dot />
          <span>No size limit</span>
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1 text-xs text-emerald-600 dark:text-emerald-400",
          )}
        >
          <ShieldCheck className="size-3.5" />
          Files transfer directly device-to-device — never via a server.
        </div>
      </div>
    </div>
  );
}

function Dot() {
  return <span className="text-muted-foreground/40">·</span>;
}

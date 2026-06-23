"use client";

import * as React from "react";
import { BrowserMultiFormatReader, IScannerControls } from "@zxing/browser";
import { X, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Extracts a 6-digit code from a scanned QR payload.
 * Accepts either a raw 6-digit code or a URL like https://host/?code=123456.
 */
export function parseCodeFromText(text: string): string | null {
  const trimmed = text.trim();
  if (/^\d{6}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const c = url.searchParams.get("code");
    if (c && /^\d{6}$/.test(c)) return c;
  } catch {
    /* not a URL */
  }
  const match = trimmed.match(/\b(\d{6})\b/);
  return match ? match[1] : null;
}

export function QrScanner({
  onCode,
  onClose,
}: {
  onCode: (code: string) => void;
  onClose: () => void;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const controlsRef = React.useRef<IScannerControls | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const reader = new BrowserMultiFormatReader();

    async function start() {
      if (!videoRef.current) return;
      try {
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current,
          (result, _err, ctrl) => {
            if (result) {
              const text = result.getText();
              const code = parseCodeFromText(text);
              if (code) {
                ctrl.stop();
                onCode(code);
              }
            }
          },
        );
        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
        setActive(true);
      } catch {
        setError(
          "Camera unavailable. Allow camera access or enter the code manually.",
        );
      }
    }

    start();

    return () => {
      cancelled = true;
      try {
        controlsRef.current?.stop();
      } catch {
        /* noop */
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm">
      <div className="flex h-12 items-center justify-between px-3 text-white">
        <span className="text-sm font-medium">Scan QR code</span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-white hover:bg-white/10"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          className="max-h-full max-w-full object-contain"
          playsInline
          muted
        />
        {/* Scan reticle */}
        {active && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={cn(
                "h-56 w-56 rounded-xl border-2 border-emerald-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]",
              )}
            />
          </div>
        )}
        {error && (
          <div className="max-w-xs px-6 text-center text-sm text-white/80">
            <Camera className="mx-auto mb-3 size-8 opacity-60" />
            {error}
          </div>
        )}
      </div>
      <div className="h-12" />
    </div>
  );
}

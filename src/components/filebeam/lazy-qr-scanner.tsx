"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

/**
 * QR scanner is dynamically imported (code-split) so the heavy @zxing/browser
 * library (~150KB) only loads when the user actually opens the scanner.
 */
const QrScanner = dynamic(
  () => import("./qr-scanner").then((m) => m.QrScanner),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
        <Loader2 className="size-6 animate-spin text-white" />
      </div>
    ),
  },
);

export function LazyQrScanner({
  onCode,
  onClose,
}: {
  onCode: (code: string) => void;
  onClose: () => void;
}) {
  return <QrScanner onCode={onCode} onClose={onClose} />;
}

"use client";

import * as React from "react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

/**
 * Renders a QR code for the given text. White background, rounded border.
 * Memoized: the QR is regenerated only when `text` changes.
 */
export const QrCode = React.memo(function QrCode({
  text,
  size = 168,
  className,
}: {
  text: string;
  size?: number;
  className?: string;
}) {
  const [dataUrl, setDataUrl] = React.useState<string>("");

  React.useEffect(() => {
    let active = true;
    QRCode.toDataURL(text, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: size * 2, // crisp on retina
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        /* noop */
      });
    return () => {
      active = false;
    };
  }, [text, size]);

  return (
    <div
      className={cn("rounded-md border bg-white p-2 shadow-xs", className)}
      style={{ width: size, height: size }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt="QR code"
          width={size - 16}
          height={size - 16}
          className="h-full w-full"
          draggable={false}
        />
      ) : (
        <div className="h-full w-full animate-pulse rounded bg-muted" />
      )}
    </div>
  );
});

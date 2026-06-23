"use client";

import * as React from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QrCode } from "./qr-code";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export const CodeDisplay = React.memo(function CodeDisplay({
  code,
  waiting = false,
}: {
  code: string;
  waiting?: boolean;
}) {
  const [copied, setCopied] = React.useState(false);
  const [qrText, setQrText] = React.useState("");
  const { toast } = useToast();

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setQrText(`${window.location.origin}/?code=${code}`);
    }
  }, [code]);

  const copy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast({ title: "Code copied", description: code });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({ title: "Could not copy", description: "Copy the code manually." });
    }
  }, [code, toast]);

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-col items-center gap-2">
        <div
          className={cn(
            "font-mono text-5xl font-semibold tracking-[0.25em] text-emerald-500 sm:text-6xl",
            waiting && "animate-pulse",
          )}
        >
          {code}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={copy}
          className="h-8 gap-1.5 text-xs text-muted-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-500" /> Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" /> Copy code
            </>
          )}
        </Button>
      </div>

      {qrText && <QrCode text={qrText} size={168} />}

      <p className="text-center text-sm text-muted-foreground">
        Enter this code on another device, or scan the QR code.
      </p>
    </div>
  );
});

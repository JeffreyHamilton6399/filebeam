"use client";

import * as React from "react";
import { QrCode as QrCodeIcon } from "lucide-react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CodeInput({
  onSubmit,
  onScan,
  disabled,
}: {
  onSubmit: (code: string) => void;
  onScan: () => void;
  disabled?: boolean;
}) {
  const [value, setValue] = React.useState("");
  const submittedRef = React.useRef(false);

  const submit = React.useCallback(
    (code: string) => {
      if (submittedRef.current) return;
      if (!/^\d{6}$/.test(code)) return;
      submittedRef.current = true;
      onSubmit(code);
    },
    [onSubmit],
  );

  const handleChange = React.useCallback(
    (val: string) => {
      const digits = val.replace(/\D/g, "").slice(0, 6);
      setValue(digits);
      if (digits.length === 6) {
        submit(digits);
      }
    },
    [submit],
  );

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <InputOTP
        maxLength={6}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        autoFocus
        inputMode="numeric"
        pattern="[0-9]*"
        containerClassName="justify-center"
      >
        <InputOTPGroup
          className={cn("gap-1.5 sm:gap-2")}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <InputOTPSlot
              key={i}
              index={i}
              className="size-12 rounded-md text-2xl font-semibold sm:size-14 sm:text-3xl"
            />
          ))}
        </InputOTPGroup>
      </InputOTP>

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        <Button
          type="button"
          onClick={() => submit(value)}
          disabled={disabled || value.length !== 6}
          className="h-11 w-full bg-foreground text-background shadow-xs hover:bg-foreground/90 sm:w-44"
        >
          Enter code
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onScan}
          disabled={disabled}
          className="h-11 w-full gap-2 sm:w-44"
        >
          <QrCodeIcon className="size-4" />
          Scan QR
        </Button>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Get the 6-digit code from the sending device.
      </p>
    </div>
  );
}

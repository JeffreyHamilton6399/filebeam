"use client";

import { Upload, Download } from "lucide-react";
import { cn } from "@/lib/utils";

export type Mode = "send" | "receive";

export function ModeToggle({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (m: Mode) => void;
}) {
  return (
    <div className="flex shrink-0 justify-center px-4 pt-3">
      <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
        <ToggleButton active={mode === "send"} onClick={() => onChange("send")} icon={Upload} label="Send" />
        <ToggleButton active={mode === "receive"} onClick={() => onChange("receive")} icon={Download} label="Receive" />
      </div>
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  );
}

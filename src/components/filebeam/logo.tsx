"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * FileBeam logo mark — a flat lightning "beam" bolt.
 * Pure SVG; bolt is emerald. Memoized (static).
 */
export const BeamMark = React.memo(function BeamMark({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-7", className)}
      role="img"
      aria-label="FileBeam"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="32" height="32" rx="8" className="fill-emerald-500" />
      <path d="M18 4 9 18h5l-1 10 9-14h-5l1-10z" className="fill-white" />
    </svg>
  );
});

export const Logo = React.memo(function Logo({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <BeamMark />
      <span className="text-base font-semibold tracking-tight">
        File<span className="text-emerald-500">Beam</span>
      </span>
    </div>
  );
});

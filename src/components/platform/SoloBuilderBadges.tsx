"use client";

import React from "react";
import { CheckCircle2, Moon, Truck, Weight, Wrench } from "lucide-react";
import type { SoloBuilderRealism } from "@/types/project";

export function SoloBuilderBadges({
  realism,
  ircPermitExempt,
  darkSkyCompliant,
  windMph,
}: {
  realism?: SoloBuilderRealism;
  ircPermitExempt?: boolean;
  darkSkyCompliant?: boolean;
  windMph?: number;
}) {
  if (!realism && !ircPermitExempt && !darkSkyCompliant) return null;

  return (
    <div className="flex flex-wrap gap-2 font-mono text-[11px]">
      {realism && (
        <>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100/90 px-2.5 py-1 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            <Weight className="h-3.5 w-3.5 text-zinc-500" />
            Max Lift: <strong>{realism.heaviest_single_lift_lb} lb</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100/90 px-2.5 py-1 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            <Truck className="h-3.5 w-3.5 text-zinc-500" />
            <strong>{realism.vehicle_class}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100/90 px-2.5 py-1 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            <Wrench className="h-3.5 w-3.5 text-zinc-500" />
            <strong>{realism.tool_tier}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold ${
              ircPermitExempt
                ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {realism.permit_threshold}
          </span>
        </>
      )}
      {darkSkyCompliant && (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-indigo-900 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-indigo-300">
          <Moon className="h-3.5 w-3.5" />
          Dark-Sky &le;2700K
        </span>
      )}
      {windMph && (
        <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          ASCE 7-22: <strong>{windMph} mph</strong>
        </span>
      )}
    </div>
  );
}

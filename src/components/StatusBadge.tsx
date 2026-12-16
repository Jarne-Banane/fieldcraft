import React from "react";
import type { ProjectStatus } from "@/types/project";

const STATUS_STYLES: Record<ProjectStatus, string> = {
  "Built & Proven":
    "border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300",
  Verified:
    "border-teal-600/30 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300",
  Prototyping:
    "border-amber-600/30 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-300",
  "AI Concept":
    "border-sky-600/30 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/60 dark:text-sky-300",
};

const DOT_STYLES: Record<ProjectStatus, string> = {
  "Built & Proven": "bg-emerald-500",
  Verified: "bg-teal-500",
  Prototyping: "bg-amber-500",
  "AI Concept": "bg-sky-500",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const style =
    STATUS_STYLES[status] ||
    "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  const dot = DOT_STYLES[status] || "bg-zinc-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status === "Verified" ? "Catalog design" : status === "Built & Proven" ? "Build documented" : status}
    </span>
  );
}

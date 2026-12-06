"use client";

import React from "react";
import { Compass } from "lucide-react";

export function StayInPrototypeBanner({
  projectName,
  bookingUrl = "/pods/",
}: {
  projectName: string;
  bookingUrl?: string;
}) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C4552D]/35 bg-[#FAF8F5] p-5 dark:border-amber-700/40 dark:bg-amber-950/20">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#C4552D] dark:text-amber-400">
          <Compass className="h-3.5 w-3.5" />
          Living Showroom · Terlingua / Brewster County, TX
        </div>
        <h3 className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-50">
          Sleep in the physical {projectName} prototype before you build it.
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          Test off-grid solar autonomy, Chihuahuan Desert thermal performance, IPC wet-vent plumbing,
          and &le;2700K dark-sky views firsthand in West Texas.
        </p>
      </div>
      <a
        href={bookingUrl}
        className="rounded-lg bg-[#C4552D] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 dark:bg-amber-500 dark:text-zinc-950"
      >
        Explore Pods &amp; Prototype Site &rarr;
      </a>
    </div>
  );
}

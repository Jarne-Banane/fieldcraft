"use client";

import React from "react";
import {
  Calendar,
  Eye,
  GitBranch,
  Lightbulb,
  Wrench,
} from "lucide-react";
import type { BuildLogEntry, ProjectLayer } from "@/types/project";

interface BuildLogViewProps {
  entries: BuildLogEntry[];
  layers: ProjectLayer[];
  onSyncPhaseIn3D?: (layerOrder: number) => void;
}

export function BuildLogView({
  entries,
  layers,
  onSyncPhaseIn3D,
}: BuildLogViewProps) {
  if (!entries || entries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
        No field prototype log entries have been published for this assembly yet.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-4 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
        <strong className="text-zinc-950 dark:text-zinc-100">
          AI-to-Reality Field Verification:
        </strong>{" "}
        Every revision below documents how the parametric 3D design held up during
        real-world desert assembly — including fastener changes, wind-load fixes, and
        field lessons rolled back into the BOM and 3D model.
      </div>

      <div className="relative space-y-8 before:absolute before:bottom-4 before:left-4 before:top-4 before:hidden before:w-px before:bg-zinc-200 dark:before:bg-zinc-800 md:before:block">
        {entries.map((entry, idx) => {
          const targetLayer = entry.compareLayerOrder
            ? layers.find((l) => l.order === entry.compareLayerOrder)
            : null;

          return (
            <article
              key={entry.id || idx}
              className="relative rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950 md:ml-10 sm:p-6"
            >
              {/* Timeline Marker */}
              <div className="absolute -left-10 top-6 hidden h-8 w-8 items-center justify-center rounded-full border-2 border-amber-600 bg-white font-mono text-xs font-bold text-amber-700 dark:bg-zinc-950 dark:text-amber-400 md:flex">
                {String(idx + 1).padStart(2, "0")}
              </div>

              {/* Entry Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                      {entry.version}
                    </span>
                    {entry.phase && (
                      <span className="rounded-md bg-amber-600/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        {entry.phase}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {entry.date}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    {entry.title}
                  </h3>
                </div>

                {onSyncPhaseIn3D && entry.compareLayerOrder && (
                  <button
                    type="button"
                    onClick={() => onSyncPhaseIn3D(entry.compareLayerOrder!)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-amber-600 hover:bg-amber-50 hover:text-amber-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-amber-500 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>
                      Compare in 3D (Step {entry.compareLayerOrder}
                      {targetLayer ? `: ${targetLayer.label}` : ""})
                    </span>
                  </button>
                )}
              </div>

              {/* Body: Photo + Field Notes */}
              <div className="mt-4 grid gap-6 lg:grid-cols-12">
                {entry.photoUrl && (
                  <figure className="lg:col-span-5">
                    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={entry.photoUrl}
                        alt={entry.photoCaption || entry.title}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    </div>
                    {entry.photoCaption && (
                      <figcaption className="mt-2 text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                        {entry.photoCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                <div
                  className={
                    entry.photoUrl ? "space-y-4 lg:col-span-7" : "space-y-4 lg:col-span-12"
                  }
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      <Wrench className="h-3 w-3" />
                      <span>Field Summary</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {entry.notes}
                    </p>
                  </div>

                  {entry.lessonsLearned && entry.lessonsLearned.length > 0 && (
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/20">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                        <Lightbulb className="h-3.5 w-3.5" />
                        <span>Field Lessons Learned</span>
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                        {entry.lessonsLearned.map((lesson, lIdx) => (
                          <li key={lIdx} className="flex gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                            <span>{lesson}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {entry.versionDiff && entry.versionDiff.length > 0 && (
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>Design Revisions</span>
                      </div>
                      <ul className="mt-2 space-y-1.5 font-mono text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {entry.versionDiff.map((diff, dIdx) => (
                          <li key={dIdx}>{diff}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Download, ExternalLink, Layers, Scissors } from "lucide-react";
import type { ConnectionDetail } from "@/types/project";

export function ConnectionDetailsPanel({
  details,
  referencedIds = [],
}: {
  details: ConnectionDetail[];
  referencedIds?: string[];
}) {
  const [selectedId, setSelectedId] = useState<string>(
    referencedIds[0] || details[0]?.id || ""
  );

  if (!details.length) return null;

  const active =
    details.find((d) => d.id === selectedId) || details[0];
  const refSet = new Set(referencedIds);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {details.map((d) => {
          const isSelected = d.id === active.id;
          const isRef = refSet.has(d.id);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedId(d.id)}
              className={`rounded-xl border p-3 text-left transition-all ${
                isSelected
                  ? "border-amber-600 bg-amber-50/70 ring-1 ring-amber-600/30 dark:border-amber-500 dark:bg-amber-950/30"
                  : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {d.category}
                </span>
                {isRef && (
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    USED HERE
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                {d.title}
              </div>
              <div className="mt-1 font-mono text-[10px] text-amber-700 dark:text-amber-400">
                {d.code_ref}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Dimensioned SVG Viewer */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-600" />
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {active.title}
              </h4>
            </div>
            <p className="font-mono text-[11px] text-zinc-500">{active.code_ref}</p>
          </div>
          <a
            href={active.svgUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Full SVG
          </a>
        </div>

        <div className="grid gap-6 p-5 lg:grid-cols-12">
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white p-3 lg:col-span-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.svgUrl}
              alt={active.title}
              className="mx-auto max-h-[380px] w-full object-contain"
            />
          </div>
          <div className="space-y-3 lg:col-span-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Verified Hardware &amp; Layer Stack
            </div>
            <ul className="space-y-2 text-xs text-zinc-800 dark:text-zinc-200">
              {active.hardware.map((hw, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  {hw}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LaserKitCard({
  dxfUrl = "/kits/tipi_10_5in_laser_kit.dxf",
  svgUrl = "/kits/tipi_10_5in_laser_kit.svg",
}: {
  dxfUrl?: string;
  svgUrl?: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
            <Scissors className="h-3 w-3" />
            Kerf-Compensated Desktop Laser Kit (10.5&quot; Scale Model)
          </div>
          <h3 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            10.5&quot; Miniature Terlingua Timber Tipi — Laser-Cut Physical Twin
          </h3>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Nested onto a single 18&quot; &times; 12&quot; sheet of 1/8&quot; Baltic birch or basswood
            plywood with <code className="font-mono">0.007&quot;</code> kerf-compensated press-fit
            slots (<code className="font-mono">0.118&quot;</code>). Press all 16 rafters into the
            top compression ring to test the exact full-scale 20-ft reciprocal geometry on your desk.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href={dxfUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              Download AutoCAD R12 (.dxf)
            </a>
            <a
              href={svgUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <Download className="h-3.5 w-3.5" />
              Download Laser SVG (.svg)
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white p-2 lg:w-72">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={svgUrl}
            alt="10.5 inch miniature tipi laser cut sheet layout"
            className="h-40 w-full object-contain"
          />
        </div>
      </div>
    </div>
  );
}

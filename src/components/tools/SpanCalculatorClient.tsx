"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

// Verified 2021 IRC Table R502.3.1(2) 40 psf LL / 10 psf DL (L/360) max spans in feet
const IRC_SPANS: Record<string, Record<string, Record<number, number>>> = {
  "SYP #2": {
    "2x6": { 12: 10.25, 16: 9.33, 24: 7.58 },
    "2x8": { 12: 13.5, 16: 11.83, 24: 9.67 },
    "2x10": { 12: 16.17, 16: 14.0, 24: 11.42 },
    "2x12": { 12: 19.08, 16: 16.5, 24: 13.5 },
  },
  "DF-L #2": {
    "2x6": { 12: 10.75, 16: 9.75, 24: 8.08 },
    "2x8": { 12: 14.17, 16: 12.58, 24: 10.25 },
    "2x10": { 12: 18.08, 16: 15.42, 24: 12.58 },
    "2x12": { 12: 21.75, 16: 17.83, 24: 14.58 },
  },
};

export function SpanCalculatorClient() {
  const [species, setSpecies] = useState("SYP #2");
  const [size, setSize] = useState("2x8");
  const [spacing, setSpacing] = useState(16);
  const [spanFt, setSpanFt] = useState(11.5);

  const maxFt = IRC_SPANS[species][size][spacing];
  const dcr = spanFt / maxFt;
  const pass = dcr <= 1.0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/tools/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Engineering Tools
      </Link>

      <div className="mt-4 space-y-6">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#C2410C] dark:text-amber-400">
            2021 IRC Table R502.3.1(2)
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141413] dark:text-zinc-50 sm:text-3xl">
            Free 2021 IRC Joist Span Calculator
          </h1>
          <p className="mt-2 text-sm text-[#57534E] dark:text-zinc-400">
            Instant living-area floor joist check (40 psf live load, 10 psf dead load, L/360
            deflection limit) using verified prescriptive IRC span tables.
          </p>
        </div>

        <div className="grid gap-4 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 text-sm dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Species &amp; Grade
            <select
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="SYP #2">SYP #2</option>
              <option value="DF-L #2">DF-L #2</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Nominal Size
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="2x6">2×6</option>
              <option value="2x8">2×8</option>
              <option value="2x10">2×10</option>
              <option value="2x12">2×12</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            On-Center Spacing
            <select
              value={spacing}
              onChange={(e) => setSpacing(Number(e.target.value))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value={12}>12&quot; o.c.</option>
              <option value={16}>16&quot; o.c.</option>
              <option value={24}>24&quot; o.c.</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Clear Span (ft)
            <input
              type="number"
              step="0.25"
              min="1"
              max="30"
              value={spanFt}
              onChange={(e) => setSpanFt(Number(e.target.value) || 0)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
        </div>

        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 font-mono ${
            pass
              ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {pass ? (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            )}
            <div>
              <div className="text-lg font-bold">{pass ? "PASS" : "FAIL — UPSIZE MEMBER"}</div>
              <div className="text-xs opacity-80">
                Actual: {spanFt.toFixed(2)} ft vs. IRC Max: {maxFt.toFixed(2)} ft ({size} {species} @ {spacing}&quot; o.c.)
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-1.5 text-sm font-bold text-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-100">
            DCR: {dcr.toFixed(3)}
          </div>
        </div>
      </div>

      <EngineeringDisclaimer />
    </div>
  );
}

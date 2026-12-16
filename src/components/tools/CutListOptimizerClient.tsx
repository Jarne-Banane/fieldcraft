"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

const STOCK_OPTIONS = [
  { label: "20-ft McCoy's SYP #2 Bulk Special ($13.93)", lenIn: 240, price: 13.93 },
  { label: "16-ft Standard Yard SYP #2 ($15.40)", lenIn: 192, price: 15.4 },
  { label: "12-ft Standard Yard SYP #2 ($12.10)", lenIn: 144, price: 12.1 },
  { label: "8-ft Standard Yard SYP #2 ($8.95)", lenIn: 96, price: 8.95 },
];

export function CutListOptimizerClient() {
  const [cutIn, setCutIn] = useState(93);
  const [qty, setQty] = useState(12);
  const [kerfIn, setKerfIn] = useState(0.125);

  const evaluations = STOCK_OPTIONS.map((opt) => {
    const feasible = Number.isInteger(qty) && qty>0 && kerfIn>=0 && kerfIn<=0.5 && cutIn <= opt.lenIn && cutIn > 0;
    const perBoard = feasible
      ? Math.max(1, Math.floor((opt.lenIn + kerfIn) / (cutIn + kerfIn)))
      : 0;
    const boards = feasible ? Math.ceil(qty / perBoard) : 0;
    const totalCost = boards * opt.price;
    const totalStockIn = boards * opt.lenIn;
    const wastePct =
      totalStockIn > 0 ? ((totalStockIn - qty * cutIn) / totalStockIn) * 100 : 0;
    return { ...opt, feasible, perBoard, boards, totalCost, wastePct };
  });

  const best = evaluations
    .filter((e) => e.feasible)
    .sort((a, b) => a.totalCost - b.totalCost)[0];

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
            West Texas Lumberyard Arbitrage
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141413] dark:text-zinc-50 sm:text-3xl">
            1D Lumber Cut-List &amp; McCoy&apos;s 20-ft SYP Optimizer
          </h1>
          <p className="mt-2 text-sm text-[#57534E] dark:text-zinc-400">
            Compares kerf-compensated board nesting across 8-ft, 12-ft, 16-ft, and McCoy&apos;s
            Alpine TX 20-ft SYP #2 bulk special-order pricing.
          </p>
        </div>

        <div className="grid gap-4 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 text-sm dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-3">
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Cut Length (in)
            <input
              type="number"
              min="1"
              max="240"
              value={cutIn}
              onChange={(e) => setCutIn(Number(e.target.value) || 0)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Piece Quantity
            <input
              type="number"
              min="1"
              max="500"
              value={qty}
              onChange={(e) => setQty(Number(e.target.value) || 0)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Saw Kerf (in)
            <input
              type="number"
              step="0.0625"
              min="0"
              max="0.5"
              value={kerfIn}
              onChange={(e) => setKerfIn(Number(e.target.value) || 0)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
        </div>

        {!best && <p role="alert">Enter a positive length that fits the stock, a whole quantity above zero and a kerf from 0 to 0.5 inches.</p>}
        {best && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 font-mono text-[#141413] dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-100">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
              Lowest single-length cost at sample prices
            </div>
            <div className="mt-1 text-base font-bold">
              Buy {best.boards}&times; {best.lenIn / 12}-ft boards ({best.perBoard} cuts/board) · Est.
              Cost: ${best.totalCost.toFixed(2)} · Waste: {best.wastePct.toFixed(1)}%
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead className="bg-[#F2EFE8] font-mono text-xs uppercase text-[#57534E] dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-2.5">Stock Option</th>
                <th className="px-4 py-2.5 text-right">Cuts/Stick</th>
                <th className="px-4 py-2.5 text-right">Sticks</th>
                <th className="px-4 py-2.5 text-right">Waste</th>
                <th className="px-4 py-2.5 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE5DA] dark:divide-zinc-900">
              {evaluations.map((e) => (
                <tr key={e.label} className={best?.label === e.label ? "bg-amber-50/60 dark:bg-amber-950/20" : ""}>
                  <td className="px-4 py-2.5 font-medium text-[#141413] dark:text-zinc-100">{e.label}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{e.feasible ? e.perBoard : "—"}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{e.feasible ? e.boards : "Too short"}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{e.feasible ? `${e.wastePct.toFixed(1)}%` : "—"}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-[#C2410C] dark:text-amber-400">
                    {e.feasible ? `$${e.totalCost.toFixed(2)}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <EngineeringDisclaimer />
    </div>
  );
}

"use client";
import React from "react";

export function VarianceLedgerCard({ ledger }: { ledger: any }) {
  if (!ledger) return null;
  const run = ledger.field_runs?.[0];
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">AI vs. Reality · Field Variance Ledger</h3>
        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">{run?.status ?? "open"}</span>
      </div>
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
          <div className="text-stone-500">Predicted / Actual Cost</div>
          <div className="font-mono font-bold text-stone-900 mt-0.5">${ledger.predicted.cost_usd.toLocaleString()} / {run?.actual_cost_usd ? `$${run.actual_cost_usd}` : "Pending"}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
          <div className="text-stone-500">Predicted / Actual Hours</div>
          <div className="font-mono font-bold text-stone-900 mt-0.5">{ledger.predicted.build_hours}h / {run?.actual_hours ? `${run.actual_hours}h` : "Pending"}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
          <div className="text-stone-500">Predicted Lumber Waste</div>
          <div className="font-mono font-bold text-stone-900 mt-0.5">{ledger.predicted.waste_pct}%</div>
        </div>
      </div>
      {run?.lessons_learned?.length > 0 && (
        <ul className="text-xs text-stone-700 list-disc pl-5 space-y-1">
          {run.lessons_learned.map((l: string, i: number) => <li key={i}>{l}</li>)}
        </ul>
      )}
    </div>
  );
}

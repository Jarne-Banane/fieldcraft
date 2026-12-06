"use client";

import React, { useState } from "react";
import { ClipboardList, Download, PlusCircle } from "lucide-react";
import type { FieldVarianceCsvRow, VarianceLedger } from "@/types/project";

export function VarianceLedgerCard({
  ledger,
  cieloVistaRows = [],
  projectSlug,
}: {
  ledger: VarianceLedger | null;
  cieloVistaRows?: FieldVarianceCsvRow[];
  projectSlug: string;
}) {
  const [customRuns, setCustomRuns] = useState<
    { builder: string; hours: number; cost: number; notes: string; date: string }[]
  >([]);
  const [builder, setBuilder] = useState("");
  const [hours, setHours] = useState("36");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");

  if (!ledger && cieloVistaRows.length === 0) return null;
  const run = ledger?.field_runs?.[0];
  const activeFieldEntries = cieloVistaRows.filter((r) => r.ai_predicted_spec);

  return (
    <div className="space-y-5">
      {ledger && (
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                AI vs. Reality · Field Variance Ledger
              </h3>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
              {run?.status ?? "open"}
            </span>
          </div>

          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-zinc-500">Predicted / Actual Cost</div>
              <div className="mt-1 font-mono text-sm font-bold text-zinc-950 dark:text-zinc-100">
                ${ledger.predicted.cost_usd.toLocaleString()} /{" "}
                {run?.actual_cost_usd ? `$${run.actual_cost_usd.toLocaleString()}` : "Pending"}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-zinc-500">Predicted / Actual Hours</div>
              <div className="mt-1 font-mono text-sm font-bold text-zinc-950 dark:text-zinc-100">
                {ledger.predicted.build_hours}h /{" "}
                {run?.actual_hours ? `${run.actual_hours}h` : "Pending"}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-zinc-500">Predicted Lumber Waste</div>
              <div className="mt-1 font-mono text-sm font-bold text-zinc-950 dark:text-zinc-100">
                {ledger.predicted.waste_pct}%
              </div>
            </div>
          </div>

          {run?.lessons_learned && run.lessons_learned.length > 0 && (
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs text-zinc-700 dark:text-zinc-300">
              {run.lessons_learned.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Pre-populated Cielo Vista Ranch Real Field Variance Table */}
      {activeFieldEntries.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Cielo Vista Ranch — Live Field Receipt &amp; Framing Variance Log ({activeFieldEntries.length} Entries)
              </h4>
              <p className="text-[11px] text-zinc-500">
                Real Terlingua field findings rolled directly back into utility pods &amp; v1.0 catalog specs.
              </p>
            </div>
            <a
              href="/variance_ledger/ai_vs_reality_variance_ledger.csv"
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
                  <th className="px-3 py-2">ID / Date</th>
                  <th className="px-3 py-2">Subsystem</th>
                  <th className="px-3 py-2">AI Predicted Spec</th>
                  <th className="px-3 py-2">Field Reality Finding</th>
                  <th className="px-3 py-2">Field Fix Applied</th>
                  <th className="px-3 py-2 text-right">Hrs &Delta;</th>
                  <th className="px-3 py-2 text-right">Cost &Delta;</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                {activeFieldEntries.map((row) => (
                  <tr key={row.entry_id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">{row.entry_id}</div>
                      <div className="text-[10px] text-zinc-500">{row.date_logged}</div>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">
                      <div>{row.subsystem}</div>
                      <div className="font-mono text-[10px] text-amber-700 dark:text-amber-400">
                        {row.pod_id}
                      </div>
                    </td>
                    <td className="max-w-[200px] px-3 py-2.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                      {row.ai_predicted_spec}
                    </td>
                    <td className="max-w-[210px] px-3 py-2.5 text-[11px] text-zinc-800 dark:text-zinc-200">
                      {row.field_reality_finding}
                    </td>
                    <td className="max-w-[230px] px-3 py-2.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                      {row.field_fix_applied}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                      {row.hours_delta || "0"}h
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                      {row.cost_delta_usd ? `$${row.cost_delta_usd}` : "$0"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Field Verification Submission Form */}
      <form
        className="no-print rounded-xl border border-zinc-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        onSubmit={(e) => {
          e.preventDefault();
          if (!builder.trim() || !notes.trim()) return;
          setCustomRuns((prev) => [
            {
              builder: builder.trim(),
              hours: Number(hours) || 0,
              cost: Number(cost) || 0,
              notes: notes.trim(),
              date: new Date().toISOString().slice(0, 10),
            },
            ...prev,
          ]);
          setNotes("");
        }}
      >
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
          <PlusCircle className="h-3.5 w-3.5 text-amber-600" />
          Log Field Verification for {projectSlug}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <input
            value={builder}
            onChange={(e) => setBuilder(e.target.value)}
            placeholder="Builder / GitHub Handle"
            className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
            required
          />
          <input
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            type="number"
            placeholder="Actual Hours"
            className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 font-mono dark:border-zinc-700 dark:bg-zinc-900"
            required
          />
          <input
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            type="number"
            placeholder="Actual Cost ($)"
            className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 font-mono dark:border-zinc-700 dark:bg-zinc-900"
            required
          />
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="What broke, took longer, or beat the BOM?"
          className="mt-2 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
          required
        />
        <button
          type="submit"
          className="mt-2 rounded-lg bg-zinc-950 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
        >
          Append Local Field Note
        </button>

        {customRuns.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            {customRuns.map((cr, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-900 dark:bg-emerald-950/30"
              >
                <div className="flex justify-between font-mono text-[11px] font-semibold">
                  <span>{cr.builder} · {cr.date}</span>
                  <span>{cr.hours}h · ${cr.cost.toLocaleString()}</span>
                </div>
                <p className="mt-1 text-zinc-700 dark:text-zinc-300">{cr.notes}</p>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}

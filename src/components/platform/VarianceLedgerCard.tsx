"use client";

import React, { useEffect, useState } from "react";
import { Check, ClipboardList, Copy, Download, PlusCircle, Trash2 } from "lucide-react";
import type { FieldVarianceCsvRow, VarianceLedger } from "@/types/project";
import { SITE_CONFIG } from "@/config/site";

interface LocalFieldNote {
  id: string;
  builder: string;
  hours: number | null;
  cost: number | null;
  notes: string;
  date: string;
}

export function VarianceLedgerCard({
  ledger,
  cieloVistaRows = [],
  projectSlug,
}: {
  ledger: VarianceLedger | null;
  cieloVistaRows?: FieldVarianceCsvRow[];
  projectSlug: string;
}) {
  const storageKey = `fieldcraft-field-notes-${projectSlug}`;
  const [customRuns, setCustomRuns] = useState<LocalFieldNote[]>([]);
  const [builder, setBuilder] = useState("");
  const [hours, setHours] = useState("");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomRuns(parsed);
      }
    } catch {
      // ignore localStorage errors
    }
  }, [storageKey]);

  const persistRuns = (next: LocalFieldNote[]) => {
    setCustomRuns(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  if (!ledger && cieloVistaRows.length === 0) return null;
  const run = ledger?.field_runs?.[0];
  const activeFieldEntries = cieloVistaRows.filter((r) => r.ai_predicted_spec);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!builder.trim()) {
      setFormError("Please enter your name, builder handle, or GitHub username.");
      return;
    }
    if (!notes.trim()) {
      setFormError("Please describe what happened in the field (cost delta, collision, or time note).");
      return;
    }

    setFormError(null);
    const parsedHours = hours.trim() ? Number(hours) : null;
    const parsedCost = cost.trim() ? Number(cost) : null;
    const entry: LocalFieldNote = {
      id: `${Date.now()}`,
      builder: builder.trim(),
      hours: parsedHours !== null && Number.isFinite(parsedHours) ? parsedHours : null,
      cost: parsedCost !== null && Number.isFinite(parsedCost) ? parsedCost : null,
      notes: notes.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    persistRuns([entry, ...customRuns]);
    setNotes("");
    setHours("");
    setCost("");
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 5000);
  };

  const handleCopyMarkdown = (note: LocalFieldNote) => {
    const md = [
      `### Field Variance Report — \`${projectSlug}\``,
      `- **Builder:** ${note.builder}`,
      `- **Date:** ${note.date}`,
      note.hours !== null ? `- **Actual Hours:** ${note.hours}h` : null,
      note.cost !== null ? `- **Actual Cost:** $${note.cost.toLocaleString("en-US")}` : null,
      "",
      note.notes,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard?.writeText(md);
    setCopiedId(note.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="space-y-5">
      {ledger && (
        <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#C2410C] dark:text-amber-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
                AI vs. Reality · Field Variance Ledger
              </h3>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
              {run?.status ?? "open"}
            </span>
          </div>

          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-lg border border-[#E6E0D4] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-[#57534E] dark:text-zinc-400">Predicted / Actual Cost</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#141413] dark:text-zinc-100">
                ${ledger.predicted.cost_usd.toLocaleString("en-US")} /{" "}
                {run?.actual_cost_usd ? `$${run.actual_cost_usd.toLocaleString("en-US")}` : "Pending"}
              </div>
            </div>
            <div className="rounded-lg border border-[#E6E0D4] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-[#57534E] dark:text-zinc-400">Predicted / Actual Hours</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#141413] dark:text-zinc-100">
                {ledger.predicted.build_hours}h /{" "}
                {run?.actual_hours ? `${run.actual_hours}h` : "Pending"}
              </div>
            </div>
            <div className="rounded-lg border border-[#E6E0D4] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-[#57534E] dark:text-zinc-400">Predicted Lumber Waste</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#141413] dark:text-zinc-100">
                {ledger.predicted.waste_pct}%
              </div>
            </div>
          </div>

          {run?.lessons_learned && run.lessons_learned.length > 0 && (
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs text-[#44403C] dark:text-zinc-300">
              {run.lessons_learned.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Pre-populated Cielo Vista Ranch Real Field Variance Table */}
      {activeFieldEntries.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] dark:border-zinc-800 dark:bg-[#161614]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2] bg-[#F2EFE8] px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
                Cielo Vista Ranch — Live Field Receipt &amp; Framing Variance Log ({activeFieldEntries.length} Entries)
              </h4>
              <p className="mt-0.5 text-xs text-[#57534E] dark:text-zinc-400">
                Real Terlingua field findings rolled directly back into utility pods &amp; v1.0 catalog specs.
              </p>
            </div>
            <a
              href="/variance_ledger/ai_vs_reality_variance_ledger.csv"
              download
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D6CFC2] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DDD2] font-mono text-xs uppercase tracking-wider text-[#57534E] dark:border-zinc-800 dark:text-zinc-400">
                  <th className="px-3 py-2.5">ID / Date</th>
                  <th className="px-3 py-2.5">Subsystem</th>
                  <th className="px-3 py-2.5">AI Predicted Spec</th>
                  <th className="px-3 py-2.5">Field Reality Finding</th>
                  <th className="px-3 py-2.5">Field Fix Applied</th>
                  <th className="px-3 py-2.5 text-right">Hrs &Delta;</th>
                  <th className="px-3 py-2.5 text-right">Cost &Delta;</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE5DA] bg-white dark:divide-zinc-900 dark:bg-[#161614]">
                {activeFieldEntries.map((row) => (
                  <tr key={row.entry_id} className="hover:bg-[#FAF8F4] dark:hover:bg-zinc-900/40">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono">
                      <div className="font-semibold text-[#141413] dark:text-zinc-100">{row.entry_id}</div>
                      <div className="text-xs text-[#57534E] dark:text-zinc-400">{row.date_logged}</div>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[#141413] dark:text-zinc-100">
                      <div>{row.subsystem}</div>
                      <div className="font-mono text-xs text-[#C2410C] dark:text-amber-400">
                        {row.pod_id}
                      </div>
                    </td>
                    <td className="max-w-[200px] px-3 py-2.5 text-xs text-[#57534E] dark:text-zinc-400">
                      {row.ai_predicted_spec}
                    </td>
                    <td className="max-w-[210px] px-3 py-2.5 text-xs text-[#141413] dark:text-zinc-200">
                      {row.field_reality_finding}
                    </td>
                    <td className="max-w-[230px] px-3 py-2.5 text-xs text-[#166534] dark:text-emerald-300">
                      {row.field_fix_applied}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[#44403C] dark:text-zinc-300">
                      {row.hours_delta || "0"}h
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[#141413] dark:text-zinc-100">
                      {row.cost_delta_usd ? `$${row.cost_delta_usd}` : "$0"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="rounded bg-[#EAE5DA] px-2 py-0.5 font-mono text-xs font-medium text-[#44403C] dark:bg-zinc-800 dark:text-zinc-300">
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

      {/* Field Verification Submission Form (persisted in localStorage + Copy GitHub Markdown) */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="no-print rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 text-xs dark:border-zinc-800 dark:bg-[#161614]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
            <PlusCircle className="h-4 w-4 text-[#C2410C] dark:text-amber-400" />
            <span>Log Field Note for {projectSlug}</span>
          </div>
          <span className="text-xs text-[#57534E] dark:text-zinc-400">
            Saves in this browser + generates GitHub Issue Markdown
          </span>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          <input
            aria-label="Builder or GitHub handle"
            value={builder}
            onChange={(e) => setBuilder(e.target.value)}
            placeholder="Builder / Handle (required)"
            className="h-10 rounded-lg border border-[#D6CFC2] bg-white px-3 text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <input
            aria-label="Actual hours (optional)"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            type="number"
            placeholder="Actual Hours (optional)"
            className="h-10 rounded-lg border border-[#D6CFC2] bg-white px-3 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <input
            aria-label="Actual cost in USD (optional)"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            type="number"
            placeholder="Actual Cost $ (optional)"
            className="h-10 rounded-lg border border-[#D6CFC2] bg-white px-3 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>

        <textarea
          aria-label="Field notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="What broke, took longer, or beat the BOM?"
          className="mt-2.5 w-full rounded-lg border border-[#D6CFC2] bg-white p-3 text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />

        {formError && (
          <div role="alert" className="mt-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {formError}
          </div>
        )}

        {justSaved && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <span>Saved locally in this browser. Copy Markdown below or open a GitHub issue to merge into the public ledger.</span>
            <a
              href={SITE_CONFIG.githubIssuesUrl}
              target="_blank"
              rel="noreferrer"
              className="font-mono font-semibold underline"
            >
              Open GitHub Issue &rarr;
            </a>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="min-h-[40px] rounded-lg bg-[#141413] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
          >
            Save Local Field Note
          </button>
          <span className="font-mono text-xs text-[#57534E] dark:text-zinc-400">
            {customRuns.length} saved locally
          </span>
        </div>

        {customRuns.length > 0 && (
          <div className="mt-4 space-y-2.5 border-t border-[#E2DDD2] pt-3 dark:border-zinc-800">
            {customRuns.map((cr) => (
              <div
                key={cr.id}
                className="rounded-lg border border-emerald-300/80 bg-white p-3 dark:border-emerald-900 dark:bg-zinc-900/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-semibold text-[#141413] dark:text-zinc-100">
                  <span>
                    {cr.builder} · {cr.date}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#57534E] dark:text-zinc-400">
                      {cr.hours !== null ? `${cr.hours}h` : "Hrs n/a"}
                      {" · "}
                      {cr.cost !== null ? `$${cr.cost.toLocaleString("en-US")}` : "Cost n/a"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyMarkdown(cr)}
                      className="inline-flex items-center gap-1 rounded border border-[#D6CFC2] px-2 py-1 text-xs font-medium text-[#141413] hover:bg-[#F2EFE8] dark:border-zinc-700 dark:text-zinc-200"
                    >
                      {copiedId === cr.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy MD</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete local field note"
                      onClick={() => persistRuns(customRuns.filter((x) => x.id !== cr.id))}
                      className="rounded border border-[#D6CFC2] p-1 text-[#57534E] hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-[#44403C] dark:text-zinc-300">{cr.notes}</p>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}

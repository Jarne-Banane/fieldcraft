"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import type { ProofReport, SelectedPartInfo } from "@/types/project";

export function MemberProofInspector({
  proof,
  selectedPart,
}: {
  proof: ProofReport | null;
  selectedPart?: SelectedPartInfo | null;
}) {
  if (!proof) return null;

  const selectedLayer = selectedPart?.layerId?.toLowerCase() || "";
  const selectedMesh = selectedPart?.meshName?.toLowerCase() || "";

  const isCheckRelated = (checkId: string, category: string, message: string) => {
    if (!selectedPart) return false;
    const hay = `${checkId} ${category} ${message}`.toLowerCase();
    if (selectedLayer === "foundation" && (hay.includes("pier") || hay.includes("found") || hay.includes("bearing") || hay.includes("uplift") || hay.includes("anchor"))) return true;
    if (selectedLayer === "steel" && (hay.includes("steel") || hay.includes("w18") || hay.includes("hss") || hay.includes("aisc") || hay.includes("cantilever") || hay.includes("ring"))) return true;
    if (selectedLayer === "framing" && (hay.includes("joist") || hay.includes("rafter") || hay.includes("header") || hay.includes("beam") || hay.includes("stud") || hay.includes("strut") || hay.includes("nds"))) return true;
    if ((selectedLayer === "roofing" || selectedLayer === "sheathing") && (hay.includes("wind") || hay.includes("uplift") || hay.includes("roof") || hay.includes("shear"))) return true;
    if ((selectedLayer === "glazing" || selectedLayer === "siding" || selectedLayer === "interior") && (hay.includes("thermal") || hay.includes("iecc") || hay.includes("glaz"))) return true;
    if ((selectedLayer === "solar" || selectedLayer === "electrical") && (hay.includes("solar") || hay.includes("dark") || hay.includes("nec") || hay.includes("offgrid"))) return true;
    if (selectedLayer === "plumbing" && (hay.includes("rain") || hay.includes("septic") || hay.includes("plumb") || hay.includes("dwv"))) return true;
    if (selectedMesh && hay.includes(selectedMesh.split("_")[0])) return true;
    return false;
  };

  const badgeClass =
    proof.overall_status === "PASS"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
      : proof.overall_status === "WARN"
        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
        : "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              Live Lean-for-Buildings Proof Certificate
            </h3>
            <p className="font-mono text-[10px] text-zinc-500">
              Engine v{proof.engine_version} · {proof.summary.passed} PASS · {proof.summary.warned} WARN · {proof.summary.failed} FAIL
              {selectedPart ? ` · Synced to ${selectedPart.layerId}` : ""}
            </p>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${badgeClass}`}>
          {proof.overall_status}
        </span>
      </div>

      <ul className="mt-3 grid gap-2 text-xs md:grid-cols-2">
        {proof.checks.map((c) => {
          const highlighted = isCheckRelated(c.check_id, c.category, c.message);
          const StatusIcon =
            c.status === "PASS"
              ? CheckCircle2
              : c.status === "WARN"
                ? AlertTriangle
                : XCircle;
          const iconColor =
            c.status === "PASS"
              ? "text-emerald-600 dark:text-emerald-400"
              : c.status === "WARN"
                ? "text-amber-600 dark:text-amber-400"
                : "text-red-600 dark:text-red-400";

          return (
            <li
              key={c.check_id}
              className={`flex items-start justify-between gap-2.5 rounded-lg border p-3 transition-colors ${
                highlighted
                  ? "border-amber-500 bg-amber-50/80 ring-1 ring-amber-500/30 dark:border-amber-500/70 dark:bg-amber-950/35"
                  : "border-zinc-100 bg-zinc-50/80 dark:border-zinc-800/80 dark:bg-zinc-900/50"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <StatusIcon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {c.message}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                  {c.code_ref} · <span className="uppercase">{c.category}</span>
                </div>
              </div>
              <span
                className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${
                  c.dcr !== null && c.dcr <= 0.85
                    ? "border-emerald-200 bg-white text-emerald-800 dark:border-emerald-900 dark:bg-zinc-950 dark:text-emerald-300"
                    : c.dcr !== null && c.dcr <= 1.0
                      ? "border-amber-200 bg-white text-amber-800 dark:border-amber-900 dark:bg-zinc-950 dark:text-amber-300"
                      : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                }`}
              >
                {c.dcr !== null ? `DCR ${c.dcr.toFixed(3)}` : c.status}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

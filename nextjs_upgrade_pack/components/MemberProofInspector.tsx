"use client";
import React from "react";

interface ProofCheck {
  check_id: string;
  category: string;
  status: "PASS" | "WARN" | "FAIL";
  dcr: number | null;
  message: string;
  code_ref: string;
}

export function MemberProofInspector({ proof }: { proof: { overall_status: string; checks: ProofCheck[] } }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">Live Lean-for-Buildings Proof</h3>
        <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
          {proof.overall_status}
        </span>
      </div>
      <ul className="space-y-2 text-xs">
        {proof.checks.map((c) => (
          <li key={c.check_id} className="p-2.5 rounded-lg bg-stone-50 border border-stone-100 flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-stone-900">{c.message}</div>
              <div className="text-[11px] text-stone-500 mt-0.5">{c.code_ref}</div>
            </div>
            <span className="font-mono text-[11px] font-bold shrink-0 px-2 py-0.5 rounded bg-white border border-stone-200">
              {c.dcr !== null ? `DCR ${c.dcr}` : c.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

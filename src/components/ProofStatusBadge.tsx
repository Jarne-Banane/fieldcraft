import React from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

export function ProofStatusBadge({
  status,
  passed,
  warned,
  failed,
  total,
  warnReason,
  compact = false,
}: {
  status: "PASS" | "WARN" | "FAIL";
  passed: number;
  warned?: number;
  failed?: number;
  total: number;
  warnReason?: string | null;
  compact?: boolean;
}) {
  if (!total) return <span>No saved checks</span>;
  if (failed && failed > 0 || status === "FAIL") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-950/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-red-200 backdrop-blur">
        <XCircle className="h-3 w-3 text-red-400" />
        {passed}/{total} FAIL
      </span>
    );
  }

  if (status === "WARN" || (warned && warned > 0) || passed < total) {
    const warnCount = warned && warned > 0 ? warned : Math.max(1, total - passed);
    const shortReason =
      warnReason?.includes("thermal") || warnReason?.includes("iecc")
        ? "IECC R-Val Warn"
        : `${warnCount} Warn`;
    return (
      <span
        title={`Saved checks (${passed}/${total}); ${warnCount} prescriptive warning (${warnReason || "see Proof tab"})`}
        className="inline-flex items-center gap-1 rounded-full border border-amber-500/50 bg-zinc-950/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300 backdrop-blur"
      >
        <AlertTriangle className="h-3 w-3 text-amber-400" />
        {compact ? `${passed}/${total} · ${shortReason}` : `Review · ${passed}/${total} (${shortReason})`}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 bg-zinc-950/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 backdrop-blur">
      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
      {passed}/{total} PASS
    </span>
  );
}

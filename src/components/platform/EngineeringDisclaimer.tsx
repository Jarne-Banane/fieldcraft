import React from "react";
import { ShieldAlert } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export function EngineeringDisclaimer() {
  return (
    <section
      aria-label="Engineering Disclaimer"
      className="no-print mt-12 rounded-xl border border-zinc-200 bg-zinc-50/80 p-5 pb-8 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-400"
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-1.5">
          <p className="leading-relaxed">
            <strong className="text-zinc-900 dark:text-zinc-100">
              Open-Source Educational Reference (Not a PE Stamp):
            </strong>{" "}
            Automated 2021 IRC, AWC NDS 2024, ASCE 7-22, AISC 360-22, and 2021 IECC checks
            are deterministic engineering design aids and do not replace local AHJ permitting,
            site-specific geotechnical reports, or a state-licensed Professional Engineer stamp
            where required.
          </p>
          <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-500">
            Code: MIT License · Plans, Parametric Specs &amp; 3D Models: CERN-OHL-S v2 / CC-BY-SA 4.0 ·{" "}
            {SITE_CONFIG.name} / Open Building Atlas
          </p>
        </div>
      </div>
    </section>
  );
}

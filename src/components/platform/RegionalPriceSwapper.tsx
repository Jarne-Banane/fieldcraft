"use client";

import React from "react";
import { DollarSign } from "lucide-react";

export type PricingTier = "mccoys_special_order" | "mccoys_instock" | "national_retail";

export const PRICING_MULTIPLIERS: Record<
  PricingTier,
  { label: string; lumberMult: number; sheetMult: number; note: string }
> = {
  mccoys_special_order: {
    label: "McCoy's Alpine Special-Order Bulk",
    lumberMult: 1.0,
    sheetMult: 1.0,
    note: "West Texas bulk arbitrage baseline (20-ft SYP #2 + Eclipse Radiant OSB)",
  },
  mccoys_instock: {
    label: "McCoy's Alpine In-Stock Yard",
    lumberMult: 1.48,
    sheetMult: 1.32,
    note: "Same-day walk-in yard pickup pricing (+40.8% avg over bulk)",
  },
  national_retail: {
    label: "National Big-Box Baseline",
    lumberMult: 1.55,
    sheetMult: 1.4,
    note: "Representative Home Depot / Lowe's US average (+48.3%)",
  },
};

export function RegionalPriceSwapper({
  tier,
  onChange,
  baseCostUsd,
  footprintSqFt,
}: {
  tier: PricingTier;
  onChange: (t: PricingTier) => void;
  baseCostUsd: number;
  footprintSqFt: number;
}) {
  const cfg = PRICING_MULTIPLIERS[tier];
  const est = baseCostUsd * (0.55 * cfg.lumberMult + 0.45 * cfg.sheetMult);
  const psf = footprintSqFt > 0 ? est / footprintSqFt : 0;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            <DollarSign className="h-3.5 w-3.5 text-amber-600" />
            <span>Regional Supply-Chain Pricing Engine</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="font-mono text-xl font-bold text-[#C4552D] dark:text-amber-400">
              ${est.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              (${psf.toFixed(2)}/sq ft)
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{cfg.note}</p>
        </div>

        <select
          aria-label="Select regional pricing tier"
          value={tier}
          onChange={(e) => onChange(e.target.value as PricingTier)}
          className="rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-900 focus:border-amber-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          {Object.entries(PRICING_MULTIPLIERS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

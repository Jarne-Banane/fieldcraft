"use client";
import React from "react";
import { PRICING_MULTIPLIERS, type PricingTier } from "../hooks/useFieldcraftStore";

export function RegionalPriceSwapper({
  tier,
  onChange,
  baseCostUsd,
}: {
  tier: PricingTier;
  onChange: (t: PricingTier) => void;
  baseCostUsd: number;
}) {
  const mult = PRICING_MULTIPLIERS[tier].lumberMult;
  const est = baseCostUsd * (0.55 * mult + 0.45 * PRICING_MULTIPLIERS[tier].sheetMult);
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-stone-600">Regional Pricing Engine</div>
        <div className="font-mono text-lg font-bold text-[#C4552D]">${est.toLocaleString(undefined, { maximumFractionDigits: 0 })} est. BOM</div>
      </div>
      <select
        value={tier}
        onChange={(e) => onChange(e.target.value as PricingTier)}
        className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs bg-white"
      >
        {Object.entries(PRICING_MULTIPLIERS).map(([k, v]) => (
          <option key={k} value={k}>{v.label}</option>
        ))}
      </select>
    </div>
  );
}

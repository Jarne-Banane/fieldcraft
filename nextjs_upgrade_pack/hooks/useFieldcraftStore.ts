"use client";
import { useState, useCallback } from "react";

export type PricingTier = "mccoys_special_order" | "mccoys_instock" | "national_retail";

export const PRICING_MULTIPLIERS: Record<PricingTier, { label: string; lumberMult: number; sheetMult: number }> = {
  mccoys_special_order: { label: "McCoy's Alpine Special-Order Bulk", lumberMult: 1.0, sheetMult: 1.0 },
  mccoys_instock:       { label: "McCoy's Alpine In-Stock Yard",      lumberMult: 1.48, sheetMult: 1.32 },
  national_retail:      { label: "National Big-Box Baseline",         lumberMult: 1.55, sheetMult: 1.40 },
};

export function useFieldcraftStore(initialLayers: string[]) {
  const [visibleLayers, setVisibleLayers] = useState<Record<string, boolean>>(
    () => Object.fromEntries(initialLayers.map((l) => [l, true]))
  );
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [buildStep, setBuildStep] = useState(initialLayers.length);
  const [selectedPiece, setSelectedPiece] = useState<any | null>(null);
  const [pricingTier, setPricingTier] = useState<PricingTier>("mccoys_special_order");

  const toggleLayer = useCallback((layer: string) => {
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }, []);

  return {
    visibleLayers, toggleLayer,
    explodeFactor, setExplodeFactor,
    buildStep, setBuildStep,
    selectedPiece, setSelectedPiece,
    pricingTier, setPricingTier,
  };
}

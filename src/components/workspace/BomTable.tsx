"use client";

import React, { useMemo, useState } from "react";
import {
  Crosshair,
  Download,
  Printer,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { BomItem, ProjectLayer, ProjectMetadata } from "@/types/project";
import { SITE_CONFIG } from "@/config/site";
import { formatCurrencyExact } from "@/lib/modelUtils";

interface BomTableProps {
  meta: ProjectMetadata;
  bom: BomItem[];
  bomCsvRaw: string;
  selectedPartId: string | null;
  onSelectBomRow: (item: BomItem) => void;
  priceMultiplier?: number;
}

/** Realistic West Texas surplus/salvage discount factor by building layer */
function getSurplusFactor(layerId: string, category: string): { factor: number; channel: string } {
  const l = layerId.toLowerCase();
  const c = category.toLowerCase();
  if (l === "glazing" || c.includes("window") || c.includes("door")) {
    return { factor: 0.55, channel: "FB Marketplace / Scratch & Dent Windows" };
  }
  if (l === "siding" || l === "roofing") {
    return { factor: 0.7, channel: "Odessa / Midland Metal Seconds & Surplus" };
  }
  if (l === "solar" || l === "electrical") {
    return { factor: 0.72, channel: "San Antonio / Online Pallet PV Surplus" };
  }
  if (l === "plumbing" || l === "interior") {
    return { factor: 0.75, channel: "Habitat ReStore / Salvage Fixtures" };
  }
  if (l === "steel") {
    return { factor: 0.8, channel: "El Paso Mill-Direct / Remnant Drops" };
  }
  if (l === "framing" || l === "sheathing") {
    return { factor: 0.9, channel: "McCoy's Alpine 20-ft Bundle / Cull Rack" };
  }
  return { factor: 1.0, channel: "Local Yard / Full Retail (Hardware & Concrete)" };
}

export function BomTable({
  meta,
  bom,
  bomCsvRaw,
  selectedPartId,
  onSelectBomRow,
  priceMultiplier = 1.0,
}: BomTableProps) {
  const [search, setSearch] = useState("");
  const [layerFilter, setLayerFilter] = useState<string>("all");
  const [showSurplus, setShowSurplus] = useState<boolean>(false);

  const sortedLayers: ProjectLayer[] = useMemo(
    () => [...meta.layers].sort((a, b) => a.order - b.order),
    [meta.layers]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bom.filter((item) => {
      if (
        layerFilter !== "all" &&
        item.layer.toLowerCase() !== layerFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${item.part_id} ${item.layer} ${item.category} ${item.item_name} ${item.material} ${item.nominal_size} ${item.notes}`.toLowerCase();
      return hay.includes(q);
    });
  }, [bom, layerFilter, search]);

  const groupedByLayer = useMemo(() => {
    const groups: {
      layer: ProjectLayer;
      items: BomItem[];
      subtotal: number;
      surplusSubtotal: number;
    }[] = [];

    const knownIds = new Set(sortedLayers.map((l) => l.id.toLowerCase()));

    for (const layer of sortedLayers) {
      const items = filteredItems.filter(
        (b) => b.layer.toLowerCase() === layer.id.toLowerCase()
      );
      if (items.length > 0) {
        const subtotal = items.reduce((s, i) => s + i.total_cost_usd * priceMultiplier, 0);
        const surplusSubtotal = items.reduce(
          (s, i) =>
            s + i.total_cost_usd * priceMultiplier * getSurplusFactor(i.layer, i.category).factor,
          0
        );
        groups.push({ layer, items, subtotal, surplusSubtotal });
      }
    }

    const extras = filteredItems.filter(
      (b) => !knownIds.has(b.layer.toLowerCase())
    );
    if (extras.length > 0) {
      groups.push({
        layer: {
          id: "other",
          label: "Other Components",
          color: "#71717a",
          order: 99,
        },
        items: extras,
        subtotal: extras.reduce((s, i) => s + i.total_cost_usd * priceMultiplier, 0),
        surplusSubtotal: extras.reduce(
          (s, i) =>
            s + i.total_cost_usd * priceMultiplier * getSurplusFactor(i.layer, i.category).factor,
          0
        ),
      });
    }

    return groups;
  }, [filteredItems, sortedLayers, priceMultiplier]);

  const grandTotal = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.total_cost_usd * priceMultiplier, 0),
    [filteredItems, priceMultiplier]
  );

  const surplusTotal = useMemo(
    () =>
      filteredItems.reduce(
        (sum, item) =>
          sum +
          item.total_cost_usd *
            priceMultiplier *
            getSurplusFactor(item.layer, item.category).factor,
        0
      ),
    [filteredItems, priceMultiplier]
  );

  const totalPieces = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.qty, 0),
    [filteredItems]
  );

  const handleDownloadCsv = () => {
    const content =
      bomCsvRaw ||
      [
        "part_id,layer,category,item_name,material,nominal_size,cut_length_in,miter_angles,qty,unit_cost_usd,total_cost_usd,notes",
        ...bom.map((i) =>
          [
            i.part_id,
            i.layer,
            i.category,
            `"${i.item_name.replace(/"/g, '""')}"`,
            `"${i.material.replace(/"/g, '""')}"`,
            `"${i.nominal_size.replace(/"/g, '""')}"`,
            i.cut_length_in,
            i.miter_angles,
            i.qty,
            i.unit_cost_usd.toFixed(2),
            i.total_cost_usd.toFixed(2),
            `"${i.notes.replace(/"/g, '""')}"`,
          ].join(",")
        ),
      ].join("\n");

    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${meta.slug}-cut-list-${meta.version}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintShopSheet = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Print-only Shop Sheet Title Block */}
      <div className="print-only hidden border-b-2 border-zinc-900 pb-3">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest">
              {SITE_CONFIG.name} — Contractor Shop Cut Sheet
            </div>
            <h2 className="text-xl font-bold">
              {meta.title} ({meta.version})
            </h2>
          </div>
          <div className="text-right font-mono text-xs">
            <div>Dimensions: {meta.dimensions.label || `${meta.dimensions.widthFt}' × ${meta.dimensions.depthFt}'`}</div>
            <div>Est. Materials Total: {formatCurrencyExact(showSurplus ? surplusTotal : grandTotal)}</div>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="no-print flex flex-col gap-3 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 dark:border-zinc-800 dark:bg-[#161614] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search part ID, lumber, material…"
              className="h-10 w-full rounded-lg border border-[#D6CFC2] bg-white py-2 pl-9 pr-8 text-xs text-[#141413] placeholder:text-[#78716C] focus:border-[#141413] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear BOM search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141413]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter BOM by layer"
            value={layerFilter}
            onChange={(e) => setLayerFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#D6CFC2] bg-white px-3 text-xs font-medium text-[#141413] focus:border-[#141413] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="all">All Layers ({bom.length})</option>
            {sortedLayers.map((l) => (
              <option key={l.id} value={l.id}>
                {String(l.order).padStart(2, "0")} · {l.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowSurplus((s) => !s)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              showSurplus
                ? "border-[#C2410C] bg-[#C2410C] text-white"
                : "border-[#D6CFC2] bg-white text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{showSurplus ? "Surplus Comparison: ON" : "Compare Surplus & Auctions"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D6CFC2] bg-white px-3 text-xs font-medium text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Cut List CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrintShopSheet}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#141413] px-3 text-xs font-medium text-[#FAF8F4] hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Shop Sheet</span>
          </button>
        </div>
      </div>

      {/* Sync Hint */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#57534E] dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <Crosshair className="h-3.5 w-3.5 text-[#C2410C] dark:text-amber-400" />
          Tap any row to highlight that assembly part in the 3D viewer.
        </span>
        <span className="font-mono">
          {filteredItems.length} line items · {totalPieces} pieces
        </span>
      </div>

      {/* Grouped Layer Tables */}
      <div className="space-y-4">
        {groupedByLayer.map(({ layer, items, subtotal, surplusSubtotal }) => (
          <div
            key={layer.id}
            className="print-break-avoid overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] dark:border-zinc-800 dark:bg-[#161614]"
          >
            {/* Layer Group Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2] bg-[#F2EFE8] px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: layer.color }}
                />
                <span className="font-mono text-xs text-[#57534E] dark:text-zinc-400">
                  {String(layer.order).padStart(2, "0")}
                </span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
                  {layer.label}
                </h3>
                <span className="rounded bg-[#E5DFD2] px-2 py-0.5 font-mono text-xs text-[#44403C] dark:bg-zinc-800 dark:text-zinc-300">
                  {items.length} {items.length === 1 ? "part" : "parts"}
                </span>
              </div>

              <div className="font-mono text-xs font-semibold text-[#141413] dark:text-zinc-100">
                {showSurplus ? (
                  <span>
                    Yard {formatCurrencyExact(subtotal)} · Surplus ~{formatCurrencyExact(surplusSubtotal)}
                  </span>
                ) : (
                  <span>Subtotal: {formatCurrencyExact(subtotal)}</span>
                )}
              </div>
            </div>

            {/* Responsive Side-Scrolling Table */}
            <div className="overflow-x-auto bg-white dark:bg-[#161614]">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2DDD2] font-mono text-xs uppercase tracking-wider text-[#57534E] dark:border-zinc-800 dark:text-zinc-400">
                    <th className="px-3 py-2.5">Part ID</th>
                    <th className="px-3 py-2.5">Component / Material</th>
                    <th className="px-3 py-2.5">Nominal Size</th>
                    <th className="px-3 py-2.5 text-right">Cut (in)</th>
                    <th className="px-3 py-2.5 text-center">Miters</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Yard Total</th>
                    {showSurplus && <th className="px-3 py-2.5 text-right text-[#166534]">Surplus Est.</th>}
                    <th className="px-3 py-2.5">{showSurplus ? "Sourcing Channel" : "Field Notes"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5DA] dark:divide-zinc-900">
                  {items.map((item) => {
                    const isSelected =
                      selectedPartId !== null &&
                      selectedPartId.toUpperCase() === item.part_id.toUpperCase();
                    const lineYardTotal = item.total_cost_usd * priceMultiplier;
                    const { factor, channel } = getSurplusFactor(item.layer, item.category);
                    const lineSurplus = lineYardTotal * factor;

                    return (
                      <tr
                        key={item.part_id}
                        id={`bom-row-${item.part_id}`}
                        onClick={() => onSelectBomRow(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-amber-50/95 ring-1 ring-inset ring-amber-500/50 dark:bg-amber-950/40"
                            : "hover:bg-[#FAF8F4] dark:hover:bg-zinc-900/50"
                        }`}
                      >
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-xs ${
                              isSelected
                                ? "bg-[#C2410C] text-white"
                                : "bg-[#F2EFE8] text-[#141413] dark:bg-zinc-900 dark:text-zinc-200"
                            }`}
                          >
                            {item.part_id}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#141413] dark:text-zinc-100">
                            {item.item_name}
                          </div>
                          <div className="text-xs text-[#57534E] dark:text-zinc-400">
                            {item.material} · {item.category}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[#44403C] dark:text-zinc-300">
                          {item.nominal_size}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-medium text-[#141413] dark:text-zinc-100">
                          {item.cut_length_in ? `${item.cut_length_in}"` : "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-[#57534E] dark:text-zinc-400">
                          {item.miter_angles || "0/0"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[#141413] dark:text-zinc-100">
                          {item.qty}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[#141413] dark:text-zinc-100">
                          {formatCurrencyExact(lineYardTotal)}
                        </td>
                        {showSurplus && (
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[#166534] dark:text-emerald-400">
                            {formatCurrencyExact(lineSurplus)}
                          </td>
                        )}
                        <td className="max-w-xs px-3 py-2.5 text-xs leading-snug text-[#57534E] dark:text-zinc-400">
                          {showSurplus ? channel : item.notes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Live Grand Total Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#141413] bg-[#141413] px-5 py-4 text-[#FAF8F4] dark:border-zinc-700 dark:bg-zinc-900">
        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-zinc-400">
            {layerFilter === "all" && !search
              ? "Complete Material Estimate"
              : "Filtered Material Subtotal"}
          </div>
          <div className="mt-0.5 text-xs text-zinc-300">
            {filteredItems.length} line items · {totalPieces} pieces across{" "}
            {groupedByLayer.length} building systems
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-xs uppercase tracking-wider text-amber-400">
            {showSurplus ? "Est. With West TX Surplus" : "Local Yard Total USD"}
          </div>
          <div className="font-mono text-2xl font-bold tracking-tight">
            {formatCurrencyExact(showSurplus ? surplusTotal : grandTotal)}
          </div>
          {showSurplus && (
            <div className="font-mono text-xs text-emerald-400">
              Saves ~{formatCurrencyExact(grandTotal - surplusTotal)} vs. yard baseline (
              {formatCurrencyExact(grandTotal)})
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

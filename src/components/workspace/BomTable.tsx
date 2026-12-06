"use client";

import React, { useMemo, useState } from "react";
import {
  Crosshair,
  Download,
  Printer,
  Search,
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
}

export function BomTable({
  meta,
  bom,
  bomCsvRaw,
  selectedPartId,
  onSelectBomRow,
}: BomTableProps) {
  const [search, setSearch] = useState("");
  const [layerFilter, setLayerFilter] = useState<string>("all");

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

  // Group filtered items in construction layer order
  const groupedByLayer = useMemo(() => {
    const groups: {
      layer: ProjectLayer;
      items: BomItem[];
      subtotal: number;
    }[] = [];

    const knownIds = new Set(sortedLayers.map((l) => l.id.toLowerCase()));

    for (const layer of sortedLayers) {
      const items = filteredItems.filter(
        (b) => b.layer.toLowerCase() === layer.id.toLowerCase()
      );
      if (items.length > 0) {
        const subtotal = items.reduce((s, i) => s + i.total_cost_usd, 0);
        groups.push({ layer, items, subtotal });
      }
    }

    // Any extra custom layers not declared in project.json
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
        subtotal: extras.reduce((s, i) => s + i.total_cost_usd, 0),
      });
    }

    return groups;
  }, [filteredItems, sortedLayers]);

  const grandTotal = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.total_cost_usd, 0),
    [filteredItems]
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
            <div>Est. Materials Total: {formatCurrencyExact(grandTotal)}</div>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="no-print flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search part ID, lumber, material…"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-amber-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear BOM search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter BOM by layer"
            value={layerFilter}
            onChange={(e) => setLayerFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-amber-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="all">All Layers ({bom.length})</option>
            {sortedLayers.map((l) => (
              <option key={l.id} value={l.id}>
                {String(l.order).padStart(2, "0")} · {l.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Cut List (CSV)</span>
          </button>

          <button
            type="button"
            onClick={handlePrintShopSheet}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Shop Sheet</span>
          </button>
        </div>
      </div>

      {/* Sync Hint */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <Crosshair className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          Click any BOM row to highlight that assembly part in the 3D viewer above.
        </span>
        <span className="font-mono">
          Showing {filteredItems.length} line items · {totalPieces} total pieces
        </span>
      </div>

      {/* Grouped Layer Tables */}
      <div className="space-y-4">
        {groupedByLayer.map(({ layer, items, subtotal }) => (
          <div
            key={layer.id}
            className="print-break-avoid overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
          >
            {/* Layer Group Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/90 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: layer.color }}
                />
                <span className="font-mono text-xs text-zinc-500">
                  {String(layer.order).padStart(2, "0")}
                </span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                  {layer.label}
                </h3>
                <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {items.length} {items.length === 1 ? "part" : "parts"}
                </span>
              </div>

              <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Subtotal: {formatCurrencyExact(subtotal)}
              </div>
            </div>

            {/* Responsive Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                    <th className="px-3 py-2">Part ID</th>
                    <th className="px-3 py-2">Component / Material</th>
                    <th className="px-3 py-2">Nominal Size</th>
                    <th className="px-3 py-2 text-right">Cut (in)</th>
                    <th className="px-3 py-2 text-center">Miters (°)</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2">Field Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                  {items.map((item) => {
                    const isSelected =
                      selectedPartId !== null &&
                      selectedPartId.toUpperCase() === item.part_id.toUpperCase();
                    return (
                      <tr
                        key={item.part_id}
                        id={`bom-row-${item.part_id}`}
                        onClick={() => onSelectBomRow(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-amber-50/95 ring-1 ring-inset ring-amber-500/50 dark:bg-amber-950/40"
                            : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                        }`}
                      >
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[11px] ${
                              isSelected
                                ? "bg-amber-600 text-white"
                                : "bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                            }`}
                          >
                            {item.part_id}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-zinc-950 dark:text-zinc-100">
                            {item.item_name}
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {item.material} · {item.category}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-zinc-700 dark:text-zinc-300">
                          {item.nominal_size}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-medium text-zinc-900 dark:text-zinc-100">
                          {item.cut_length_in ? `${item.cut_length_in}"` : "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-zinc-600 dark:text-zinc-400">
                          {item.miter_angles || "0/0"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.qty}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-zinc-600 dark:text-zinc-400">
                          {formatCurrencyExact(item.unit_cost_usd)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-zinc-950 dark:text-zinc-100">
                          {formatCurrencyExact(item.total_cost_usd)}
                        </td>
                        <td className="max-w-xs px-3 py-2.5 text-[11px] leading-snug text-zinc-600 dark:text-zinc-400">
                          {item.notes}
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-300 bg-zinc-950 px-5 py-4 text-white dark:border-zinc-700 dark:bg-zinc-900">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
            {layerFilter === "all" && !search
              ? "Complete Material Estimate (bom.csv)"
              : "Filtered Material Subtotal"}
          </div>
          <div className="mt-0.5 text-xs text-zinc-300">
            {filteredItems.length} line items · {totalPieces} pieces across{" "}
            {groupedByLayer.length} building systems
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
            Grand Total USD
          </div>
          <div className="font-mono text-2xl font-bold tracking-tight">
            {formatCurrencyExact(grandTotal)}
          </div>
        </div>
      </div>
    </div>
  );
}

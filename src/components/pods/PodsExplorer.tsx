"use client";

import React, { Suspense, useState,useEffect } from "react";
import {filmLink} from "../studio/films";
import {Viewer} from "../studio/Viewer";
import Link from "next/link";
import {
  Box,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Play,
  Plug,
  Scale,
  Wrench,
} from "lucide-react";
import type { FieldVarianceCsvRow, UtilityPod } from "@/types/project";
import { formatCurrency, formatCurrencyExact } from "@/lib/modelUtils";
import { useTheme } from "@/components/ThemeProvider";
import { VarianceLedgerCard } from "@/components/platform/VarianceLedgerCard";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

export function PodsExplorer({
  pods,
  varianceRows,
}: {
  pods: UtilityPod[];
  varianceRows: FieldVarianceCsvRow[];
}) {
  const [selectedPodId, setSelectedPodId] = useState<string>(pods[0]?.pod_id || "");
  const { isDark } = useTheme();

  useEffect(()=>{
    function init(){
      const id=location.hash.slice(1)
      if(pods.some(p=>p.pod_id===id)){
        setSelectedPodId(id)
        requestAnimationFrame(()=>document.getElementById('utility-view')?.scrollIntoView())
      }
    }
    init();window.addEventListener('hashchange',init)
    return ()=>window.removeEventListener('hashchange',init)
  },[pods])
  const activePod = pods.find((p) => p.pod_id === selectedPodId) || pods[0];
  if (!activePod) return null;

  const totalAllPods = pods.reduce((s, p) => s + p.bom_summary.total_usd, 0);
  const totalAllHours = pods.reduce(
    (s, p) => s + (p.solo_builder_hours.total_hours || 0),
    0
  );

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
              <Plug className="h-3 w-3" />
              Modular Off-Grid Utility Pods (v1.0.0)
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
              Off-grid utilities
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Explore the battery shed, wet wall and water tank in 3D. Connection coordinates and costs below refer to the original modules. Confirm compatibility and service clearances for your build.
          </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="font-mono text-xs uppercase text-zinc-500">All 3 Pods Total</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-[#C4552D] dark:text-amber-400">
                {formatCurrency(totalAllPods)}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="font-mono text-xs uppercase text-zinc-500">Solo Build Time</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-zinc-950 dark:text-zinc-50">
                {totalAllHours} hrs
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pod Selector Cards */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {pods.map((pod) => {
          const active = pod.pod_id === activePod.pod_id;
          return (
            <button
              key={pod.pod_id}
              type="button"
              onClick={() => {setSelectedPodId(pod.pod_id);history.replaceState(null,"","#"+pod.pod_id);document.getElementById("utility-view")?.scrollIntoView()}}
              className={`min-w-0 rounded-2xl border p-4 text-left transition-all ${
                active
                  ? "border-amber-600 bg-amber-50/70 ring-1 ring-amber-600/30 dark:border-amber-500 dark:bg-amber-950/25"
                  : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950"
              }`}
            >
              <img className="mb-4 aspect-[1.6] w-full rounded-lg object-cover" src={"/atelier/renders/"+pod.pod_id+".webp"} alt=""/>
              <div className="flex items-center justify-between">
                <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-xs font-semibold uppercase text-white dark:bg-zinc-100 dark:text-zinc-950">
                  {pod.category}
                </span>
                <span className="font-mono text-xs font-bold text-[#C4552D] dark:text-amber-400">
                  {formatCurrency(pod.bom_summary.total_usd)}
                </span>
              </div>
              <h2 className="mt-2 text-base font-bold text-zinc-950 dark:text-zinc-50">
                {pod.name}
              </h2>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  {pod.footprint_ft.width_x}&apos;&times;{pod.footprint_ft.length_z}&apos;&times;{pod.height_ft}&apos;
                </span>
                <span>{pod.utility_ports.length} snap ports</span>
                <span>{pod.solo_builder_hours.total_hours}h solo</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Pod Inspector */}
      <div id="utility-view" className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* 3D GLB Pod Viewer */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-semibold">{activePod.name}</h2>
            <a className="fc-watch-pod" href={filmLink(activePod.pod_id)}><Play size={16} fill="currentColor"/>Watch film</a>
          </div>
          <Suspense fallback={null}>
            <Viewer key={activePod.pod_id} slug={activePod.pod_id} name={activePod.name} compact/>
          </Suspense>

          {/* Snap-Port Coordinates Table */}
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Standardized Utility Snap-Port Interface Coordinates (local_xyz_ft)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 font-mono text-xs uppercase text-zinc-500 dark:border-zinc-800">
                    <th className="px-3 py-2">Port ID</th>
                    <th className="px-3 py-2">Discipline</th>
                    <th className="px-3 py-2">Dir</th>
                    <th className="px-3 py-2">XYZ (ft)</th>
                    <th className="px-3 py-2">Hardware Specification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                  {activePod.utility_ports.map((port) => (
                    <tr key={port.port_id}>
                      <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-amber-800 dark:text-amber-300">
                        {port.port_id}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs uppercase text-zinc-600 dark:text-zinc-400">
                        {port.discipline}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        {port.direction}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-zinc-900 dark:text-zinc-100">
                        [{port.local_xyz_ft.join(", ")}]
                      </td>
                      <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">{port.spec}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pod Specs, Anchors, Code Compliance & Field Lessons */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                {activePod.name}
              </h3>
              <div className="flex gap-1.5 font-mono text-xs">
                <a
                  href={activePod.glbUrl}
                  download
                  className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  <Download className="h-3 w-3" />
                  .glb
                </a>
                <a
                  href={activePod.podJsonUrl}
                  download
                  className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  <Download className="h-3 w-3" />
                  pod.json
                </a>
                <a
                  href={activePod.bomUrl}
                  download
                  className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  <Download className="h-3 w-3" />
                  bom.csv
                </a>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-900">
                <div className="flex items-center gap-1 text-xs text-zinc-500">
                  <DollarSign className="h-3 w-3" />
                  BOM
                </div>
                <div className="mt-0.5 font-mono font-bold text-[#C4552D] dark:text-amber-400">
                  {formatCurrencyExact(activePod.bom_summary.total_usd)}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-900">
                <div className="flex items-center gap-1 text-xs text-zinc-500">
                  <Scale className="h-3 w-3" />
                  Operating
                </div>
                <div className="mt-0.5 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  {activePod.operating_weight_lb.toLocaleString("en-US")} lb
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-900">
                <div className="flex items-center gap-1 text-xs text-zinc-500">
                  <Clock className="h-3 w-3" />
                  Solo Hours
                </div>
                <div className="mt-0.5 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  {activePod.solo_builder_hours.total_hours} hrs
                </div>
              </div>
            </div>

            {/* Compatible Shelter Snap Anchors */}
            <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-900">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                <Box className="h-3.5 w-3.5 text-amber-600" />
                Verified Shelter Snap Anchors
              </div>
              <div className="mt-2 space-y-2">
                {Object.entries(activePod.snap_anchors || {}).map(([shelterSlug, anchors]) => (
                  <div
                    key={shelterSlug}
                    className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/50"
                  >
                    <Link
                      href={`/projects/${shelterSlug}/`}
                      className="font-mono text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
                    >
                      {shelterSlug} &rarr;
                    </Link>
                    <ul className="mt-1 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                      {anchors.map((a) => (
                        <li key={a.slot_id} className="flex justify-between gap-2">
                          <span>{a.label}</span>
                          <span className="font-mono text-xs text-zinc-500">
                            [{a.world_xyz_ft.join(", ")}] · {a.rot_y_deg}&deg;
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Code Compliance */}
            <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-900">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                Code Compliance
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                {activePod.code_compliance.map((c, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Field Lessons */}
            {activePod.field_lessons_applied?.length > 0 && (
              <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-900">
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <Wrench className="h-3.5 w-3.5" />
                  Cielo Vista Field Lessons Rolled In
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-700 dark:text-zinc-300">
                  {activePod.field_lessons_applied.map((l, idx) => (
                    <li key={idx}>{l}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pod BOM Table */}
      <div className="mt-6 min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
            West Texas Supply-Chain BOM — {activePod.name} ({activePod.bom.length} items)
          </h3>
          <span className="font-mono text-xs font-bold text-[#C4552D] dark:text-amber-400">
            Total: {formatCurrencyExact(activePod.bom_summary.total_usd)}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 font-mono text-xs uppercase text-zinc-500 dark:border-zinc-800">
                <th className="px-3 py-2">SKU / ID</th>
                <th className="px-3 py-2">Component</th>
                <th className="px-3 py-2">Supplier</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Unit</th>
                <th className="px-3 py-2 text-right">Extended</th>
                <th className="px-3 py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
              {activePod.bom.map((row, idx) => (
                <tr key={`${row.part_id}-${idx}`}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                    {row.sku || row.part_id}
                  </td>
                  <td className="px-3 py-2 font-medium text-zinc-950 dark:text-zinc-100">
                    {row.item_name}
                  </td>
                  <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                    {row.supplier || row.material}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono">
                    {row.qty} {row.unit}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-zinc-600 dark:text-zinc-400">
                    {formatCurrencyExact(row.unit_cost_usd)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-semibold text-zinc-950 dark:text-zinc-100">
                    {formatCurrencyExact(row.total_cost_usd)}
                  </td>
                  <td className="max-w-xs px-3 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {row.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cielo Vista Ranch Master Variance Ledger */}
      <div className="mt-10 min-w-0">
        <VarianceLedgerCard
          ledger={null}
          cieloVistaRows={varianceRows}
          projectSlug={activePod.pod_id}
        />
      </div>

      <EngineeringDisclaimer />
    </div>
  );
}

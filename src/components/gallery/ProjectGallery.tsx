"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  Box,
  Calculator,
  Camera,
  DollarSign,
  Github,
  Moon,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Weight,
  Wind,
} from "lucide-react";
import type {
  FieldVarianceCsvRow,
  ProjectCardSummary,
  ProjectStatus,
} from "@/types/project";
import { SITE_CONFIG } from "@/config/site";
import { formatCurrency } from "@/lib/modelUtils";
import { StatusBadge } from "@/components/StatusBadge";
import { ProofStatusBadge } from "@/components/ProofStatusBadge";

const ALL_STATUSES: ("All" | ProjectStatus)[] = [
  "All",
  "Built & Proven",
  "Verified",
  "Prototyping",
  "AI Concept",
];

export interface PodCardSummary {
  pod_id: string;
  name: string;
  category: string;
  previewUrl: string;
  totalUsd: number;
  soloHours: number;
  portCount: number;
  footprintLabel: string;
}

export function ProjectGallery({
  projects,
  pods = [],
  variancePreview = [],
}: {
  projects: ProjectCardSummary[];
  pods?: PodCardSummary[];
  variancePreview?: FieldVarianceCsvRow[];
}) {
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [onlyPermitExempt, setOnlyPermitExempt] = useState(false);
  const [onlySoloFeasible, setOnlySoloFeasible] = useState(false);
  const [onlyDarkSky, setOnlyDarkSky] = useState(false);
  const [query, setQuery] = useState("");

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      if (p.type) set.add(p.type);
    }
    return ["All", ...Array.from(set)];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (typeFilter !== "All" && p.type !== typeFilter) return false;
      if (onlyPermitExempt && !p.ircPermitExempt) return false;
      if (onlySoloFeasible && !p.soloFeasible) return false;
      if (onlyDarkSky && !p.darkSkyCompliant) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.slug} ${p.tagline} ${p.type} ${p.buildingClassLabel} ${p.governingCheckId || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [
    projects,
    statusFilter,
    typeFilter,
    onlyPermitExempt,
    onlySoloFeasible,
    onlyDarkSky,
    query,
  ]);

  const totalPassedChecks = useMemo(
    () => projects.reduce((s, p) => s + p.proofPassed, 0),
    [projects]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950 sm:p-10">
        <div className="bg-blueprint-dots pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              <span>2021 IRC / NDS 2024 / ASCE 7-22</span>
              <span className="text-zinc-400">·</span>
              <span>3D glTF 2.0</span>
              <span className="text-zinc-400">·</span>
              <span>McCoy&apos;s Alpine TX Matrix</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl lg:text-5xl">
              {SITE_CONFIG.name} — Lean for Buildings
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
              Open-source, AI-centric off-grid architecture verified by a dual Python/TypeScript
              engineering proof engine, grounded against West Texas supply pricing, and tracked
              against real Terlingua build variance.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
              >
                <Github className="h-3.5 w-3.5" />
                <span>Fork Repo &amp; Submit PR</span>
              </a>
              <Link
                href="/pods/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Box className="h-3.5 w-3.5 text-amber-600" />
                <span>Snap-On Utility Pods ({pods.length})</span>
              </Link>
              <Link
                href="/leaderboard/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-600" />
                <span>Stratified Leaderboard</span>
              </Link>
              <Link
                href="/tools/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Calculator className="h-3.5 w-3.5 text-sky-600" />
                <span>Engineering Tools</span>
              </Link>
              <Link
                href="/agents/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Bot className="h-3.5 w-3.5 text-emerald-600" />
                <span>Agent Protocol</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Catalog Builds
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
                {String(projects.length).padStart(2, "0")}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Passing Checks
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {totalPassedChecks}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Field Patches
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold text-amber-700 dark:text-amber-400">
                {String(variancePreview.length).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section
        aria-label="Filter projects"
        className="mt-8 space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Status:
            </span>
            {ALL_STATUSES.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filter by archetype"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-amber-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {availableTypes.map((t) => (
                <option key={t} value={t}>
                  {t === "All" ? "All Archetypes" : t}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 15 verified builds…"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-amber-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 sm:w-56"
              />
            </div>
          </div>
        </div>

        {/* Quick Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-900">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyPermitExempt((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                onlyPermitExempt
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              IRC R105.2 Permit-Exempt (&le;200 sf)
            </button>

            <button
              type="button"
              onClick={() => setOnlySoloFeasible((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                onlySoloFeasible
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-amber-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              <Weight className="h-3.5 w-3.5" />
              Solo-Builder Feasible
            </button>

            <button
              type="button"
              onClick={() => setOnlyDarkSky((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                onlyDarkSky
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark-Sky &le;2700K
            </button>
          </div>

          <span className="font-mono text-[11px] text-zinc-500">
            Showing {filtered.length} of {projects.length} assemblies · Apples-to-apples Shell USD
          </span>
        </div>
      </section>

      {/* 15-Building Catalog Grid */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-zinc-300 bg-white/60 p-12 text-center dark:border-zinc-800 dark:bg-zinc-950/60">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            No buildings match your current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("All");
              setTypeFilter("All");
              setOnlyPermitExempt(false);
              setOnlySoloFeasible(false);
              setOnlyDarkSky(false);
              setQuery("");
            }}
            className="mt-3 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-950"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Link
              key={p.slug}
              href={`/projects/${p.slug}/`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
            >
              {/* Rendered 3D Hero Preview or Field Photo */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#eef0ec] dark:bg-zinc-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.thumbnailUrl}
                  alt={p.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />

                {/* Top overlay badges */}
                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={p.status} />
                  <ProofStatusBadge
                    status={p.proofStatus}
                    passed={p.proofPassed}
                    warned={p.proofWarned}
                    failed={p.proofFailed}
                    total={p.proofTotal}
                    warnReason={p.warnReason}
                    compact
                  />
                </div>
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-zinc-950/75 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-100 backdrop-blur">
                  {p.hasFieldPhotos && <Camera className="h-3 w-3 text-emerald-400" />}
                  <span>
                    {p.version} · {p.glbKb}KB
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-amber-700 dark:text-amber-400">
                      <span>{p.type}</span>
                      {p.isFlagship && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                          FLAGSHIP
                        </span>
                      )}
                    </div>
                    <h2 className="mt-0.5 text-base font-bold leading-snug tracking-tight text-zinc-950 group-hover:text-amber-700 dark:text-zinc-50 dark:group-hover:text-amber-400">
                      {p.title}
                    </h2>
                  </div>
                  <span className="mt-0.5 shrink-0 rounded-full border border-zinc-200 p-1.5 text-zinc-500 transition-colors group-hover:border-amber-600 group-hover:bg-amber-600 group-hover:text-white dark:border-zinc-800 dark:text-zinc-400">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {p.tagline}
                </p>

                {/* Apples-to-Apples Shell Pricing Spec Strip */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/70">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                      <Ruler className="h-3 w-3" />
                      <span>Area</span>
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                      {p.footprintSqFt} sf
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                      <DollarSign className="h-3 w-3" />
                      <span>Shell</span>
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#C4552D] dark:text-amber-400">
                      {formatCurrency(p.shellCostUsd)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">Shell $/sf</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                      ${p.shellPerSqFtUsd.toFixed(0)}/sf
                    </div>
                  </div>
                </div>

                {/* Turnkey + Governing DCR Transparency Strip */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.turnkeyCostUsd && (
                    <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      Turnkey {formatCurrency(p.turnkeyCostUsd)}
                    </span>
                  )}
                  {p.maxDcr !== null && (
                    <span
                      title={p.governingCheckLabel || p.governingCheckId || "Governing DCR"}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      DCR {p.maxDcr.toFixed(3)} · {p.governingCheckId}
                    </span>
                  )}
                  {p.ircPermitExempt && (
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                      IRC R105.2 Exempt
                    </span>
                  )}
                  {p.heaviestLiftLb !== null && (
                    <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      Max Lift {p.heaviestLiftLb} lb
                    </span>
                  )}
                  <span className="inline-flex items-center gap-0.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                    <Wind className="h-2.5 w-2.5" />
                    {p.windMph} mph
                  </span>
                </div>

                {/* Footer */}
                <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3.5 mt-4 font-mono text-[10px] text-zinc-500 dark:border-zinc-900 dark:text-zinc-400">
                  <span>{p.bomLineCount} BOM lines</span>
                  <span>
                    Score {p.score100.toFixed(1)} · {p.dimensionsLabel}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Closed-Loop Sim-to-Real Field Telemetry Strip */}
      {variancePreview.length > 0 && (
        <section className="mt-14 rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#C4552D] dark:text-amber-400">
                <Activity className="h-3.5 w-3.5" />
                Sim-to-Real Proof-of-Work · Cielo Vista Ranch (Terlingua, TX)
              </div>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                AI-vs-Reality Field Variance Ledger ({variancePreview.length} Live Patches)
              </h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                Where AI framing &amp; utility predictions hit physical field collisions — and how
                each patch was rolled directly back into the parametric specs.
              </p>
            </div>
            <Link
              href="/projects/cielo-vista-16x32-cabin/"
              className="rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
            >
              Inspect Full Cielo Vista Ledger &rarr;
            </Link>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {variancePreview.slice(0, 4).map((row) => (
              <div
                key={row.entry_id}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="font-bold text-amber-700 dark:text-amber-400">
                    {row.entry_id} · {row.subsystem}
                  </span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    {row.status}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                  <strong className="text-zinc-900 dark:text-zinc-200">Reality:</strong>{" "}
                  {row.field_reality_finding}
                </div>
                <div className="mt-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                  <strong>Patch Applied:</strong> {row.field_fix_applied}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modular Snap-On Utility Pods Strip */}
      {pods.length > 0 && (
        <section className="mt-10 rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                <Box className="h-3.5 w-3.5" />
                Snap-On Off-Grid Subsystems
              </div>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                Standardized Utility Pods (Snap Live onto Any Shelter)
              </h2>
            </div>
            <Link
              href="/pods/"
              className="rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              Open 3D Pod Inspector &rarr;
            </Link>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {pods.map((pod) => (
              <Link
                key={pod.pod_id}
                href="/pods/"
                className="group overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50/70 transition hover:border-amber-600 dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#eef0ec]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pod.previewUrl}
                    alt={pod.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3.5">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase text-amber-700 dark:text-amber-400">
                    <span>{pod.category}</span>
                    <span>{pod.footprintLabel}</span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    {pod.name}
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="font-bold text-[#C4552D] dark:text-amber-400">
                      +{formatCurrency(pod.totalUsd)}
                    </span>
                    <span>
                      {pod.portCount} snap ports · +{pod.soloHours}h
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

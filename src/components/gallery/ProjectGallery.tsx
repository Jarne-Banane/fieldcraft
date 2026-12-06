"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  Bot,
  Box,
  Check,
  ChevronDown,
  Github,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type {
  FieldVarianceCsvRow,
  ProjectCardSummary,
  ProjectStatus,
} from "@/types/project";
import { SITE_CONFIG } from "@/config/site";
import { formatCurrency } from "@/lib/modelUtils";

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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setFiltersOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      if (p.type) set.add(p.type);
    }
    return ["All", ...Array.from(set)];
  }, [projects]);

  const activeFilterCount =
    (onlyPermitExempt ? 1 : 0) +
    (onlySoloFeasible ? 1 : 0) +
    (onlyDarkSky ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (typeFilter !== "All" && p.type !== typeFilter) return false;
      if (onlyPermitExempt && !p.ircPermitExempt) return false;
      if (onlySoloFeasible && !p.soloFeasible) return false;
      if (onlyDarkSky && !p.darkSkyCompliant) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.slug} ${p.tagline} ${p.type} ${p.buildingClassLabel}`.toLowerCase();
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Architectural Monograph Hero */}
      <section className="relative overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] px-6 py-8 dark:border-zinc-800 dark:bg-[#161614] sm:px-10 sm:py-11">
        <div className="bg-blueprint-dots pointer-events-none absolute inset-0" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C2410C] dark:text-amber-400">
              Open Building Atlas · 2021 IRC / NDS 2024 / ASCE 7-22
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Parametric off-grid architecture, mathematically verified.
            </h1>
            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#57534E] dark:text-zinc-400 sm:text-[15px]">
              Open-source shelters verified by a deterministic Python/TypeScript proof engine,
              priced against West Texas lumber stock, and refined from real Terlingua builds.
            </p>

            {/* 2 Clean Hero CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-[#141413] px-4 py-2.5 text-xs font-semibold tracking-wide text-[#FAF8F4] transition-colors hover:bg-[#C2410C] dark:bg-[#F5F2EB] dark:text-[#141413] dark:hover:bg-[#EA580C] dark:hover:text-white"
              >
                <Github className="h-4 w-4" />
                <span>Fork &amp; Submit PR</span>
              </a>
              <Link
                href="/agents/"
                className="inline-flex items-center gap-2 rounded-md border border-[#D6CFC2] bg-white px-4 py-2.5 text-xs font-semibold tracking-wide text-[#141413] transition-colors hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-[#F5F2EB] dark:hover:border-zinc-400"
              >
                <Bot className="h-4 w-4 text-[#C2410C] dark:text-amber-400" />
                <span>Agent Protocol</span>
              </Link>
            </div>
          </div>

          {/* Crisp Architectural Metrics */}
          <div className="grid grid-cols-3 gap-6 border-t border-[#E2DDD2] pt-5 dark:border-zinc-800 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div>
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB]">
                {String(projects.length).padStart(2, "0")}
              </div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
                Builds
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#166534] dark:text-emerald-400">
                {totalPassedChecks}
              </div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
                Code Proofs
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tracking-tight text-[#C2410C] dark:text-amber-400">
                {String(variancePreview.length).padStart(2, "0")}
              </div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
                Field Patches
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Single-Row Compact Filter Bar */}
      <section
        aria-label="Filter catalog"
        className="mt-8 flex flex-col gap-3 border-b border-[#E2DDD2] pb-4 dark:border-zinc-800 md:flex-row md:items-center md:justify-between"
      >
        {/* Archetype Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {availableTypes.map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                    : "text-[#57534E] hover:bg-[#EAE5DA] hover:text-[#141413] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-[#F5F2EB]"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        {/* Search + Compact Filters Dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search builds…"
              className="w-full rounded-md border border-[#D9D3C7] bg-[#FAF8F4] py-1.5 pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8378] focus:border-[#141413] focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-[#F5F2EB] dark:focus:border-zinc-500"
            />
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeFilterCount > 0
                  ? "border-[#141413] bg-[#141413] text-[#FAF8F4] dark:border-[#F5F2EB] dark:bg-[#F5F2EB] dark:text-[#141413]"
                  : "border-[#D9D3C7] bg-[#FAF8F4] text-[#141413] hover:border-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 rounded bg-[#C2410C] px-1.5 py-0.2 font-mono text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {filtersOpen && (
              <div className="absolute right-0 z-30 mt-2 w-64 rounded-lg border border-[#E2DDD2] bg-[#FAF8F4] p-3.5 shadow-lg dark:border-zinc-800 dark:bg-[#1A1A18]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
                  Criteria
                </div>
                <div className="mt-2 space-y-1.5">
                  {[
                    {
                      label: "Permit-Exempt (≤200 sf)",
                      checked: onlyPermitExempt,
                      toggle: () => setOnlyPermitExempt((v) => !v),
                    },
                    {
                      label: "Solo-Buildable",
                      checked: onlySoloFeasible,
                      toggle: () => setOnlySoloFeasible((v) => !v),
                    },
                    {
                      label: "Dark-Sky (≤2700K)",
                      checked: onlyDarkSky,
                      toggle: () => setOnlyDarkSky((v) => !v),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.toggle}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-[#141413] hover:bg-[#EAE5DA] dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <span>{item.label}</span>
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          item.checked
                            ? "border-[#C2410C] bg-[#C2410C] text-white"
                            : "border-[#C6BFAF] dark:border-zinc-600"
                        }`}
                      >
                        {item.checked && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-3 border-t border-[#E2DDD2] pt-3 dark:border-zinc-800">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
                    Build Status
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {ALL_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                          statusFilter === st
                            ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                            : "bg-[#EAE5DA]/70 text-[#57534E] hover:text-[#141413] dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyPermitExempt(false);
                      setOnlySoloFeasible(false);
                      setOnlyDarkSky(false);
                      setStatusFilter("All");
                    }}
                    className="mt-3 w-full rounded border border-[#D9D3C7] py-1.5 text-center font-mono text-[11px] text-[#57534E] hover:border-[#141413] hover:text-[#141413] dark:border-zinc-700 dark:text-zinc-400"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 15-Building Architectural Monograph Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-[#D6CFC2] bg-[#FAF8F4] p-12 text-center dark:border-zinc-800 dark:bg-[#161614]">
          <p className="text-sm text-[#57534E] dark:text-zinc-400">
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
            className="mt-3 rounded-md bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const isPass = p.proofStatus === "PASS";
            const badgeText =
              p.status === "Built & Proven"
                ? `Built · ${p.proofPassed}/${p.proofTotal} PASS`
                : isPass
                  ? `${p.proofPassed}/${p.proofTotal} PASS`
                  : `${p.proofPassed}/${p.proofTotal} WARN`;

            return (
              <Link
                key={p.slug}
                href={`/projects/${p.slug}/`}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8B0A0] hover:shadow-sm dark:border-zinc-800 dark:bg-[#161614] dark:hover:border-zinc-600"
              >
                {/* 1. Full-Bleed Seamless Render + At Most 1 Subtle Badge */}
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#EAE5DA] bg-[#FAF8F4] dark:border-zinc-800/80 dark:bg-[#1C1B19]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.thumbnailUrl}
                    alt={p.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />

                  <span
                    className={`absolute left-3 top-3 rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide backdrop-blur-sm ${
                      isPass
                        ? "bg-[#FAF8F4]/90 text-[#166534] ring-1 ring-[#166534]/20 dark:bg-[#141413]/85 dark:text-emerald-400 dark:ring-emerald-500/30"
                        : "bg-[#FAF8F4]/90 text-[#B45309] ring-1 ring-[#B45309]/25 dark:bg-[#141413]/85 dark:text-amber-400 dark:ring-amber-500/30"
                    }`}
                  >
                    {badgeText}
                  </span>
                </div>

                {/* Card Body: Clean 3-Part Text Stack */}
                <div className="flex flex-1 flex-col p-5">
                  {/* 2. Clean Title Only (+ subtle flagship marker if flagship) */}
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-[16px] font-semibold leading-snug tracking-tight text-[#141413] transition-colors group-hover:text-[#C2410C] dark:text-[#F5F2EB] dark:group-hover:text-amber-400">
                      {p.title}
                    </h2>
                    {p.isFlagship && (
                      <span className="shrink-0 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#C2410C] dark:text-amber-400">
                        Flagship
                      </span>
                    )}
                  </div>

                  {/* 3. One Human-Written Architectural Sentence */}
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
                    {p.tagline}
                  </p>

                  {/* 4. Single Clean Monospace Spec Line */}
                  <div className="mt-auto pt-4">
                    <div className="border-t border-[#EAE5DA] pt-3 font-mono text-[11px] text-[#44403C] dark:border-zinc-800/80 dark:text-zinc-300">
                      <span>{p.footprintSqFt} sf</span>
                      <span className="mx-1.5 text-[#C6BFAF] dark:text-zinc-600">·</span>
                      <span className="font-semibold text-[#141413] dark:text-[#F5F2EB]">
                        {formatCurrency(p.shellCostUsd)}
                      </span>{" "}
                      <span className="text-[#78716C] dark:text-zinc-400">
                        (${p.shellPerSqFtUsd.toFixed(0)}/sf)
                      </span>
                      {p.maxDcr !== null && (
                        <>
                          <span className="mx-1.5 text-[#C6BFAF] dark:text-zinc-600">·</span>
                          <span>DCR {p.maxDcr.toFixed(2)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Closed-Loop Sim-to-Real Field Telemetry Strip */}
      {variancePreview.length > 0 && (
        <section className="mt-16 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C2410C] dark:text-amber-400">
                <Activity className="h-3.5 w-3.5" />
                Terlingua Field Telemetry · Cielo Vista Ranch
              </div>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB]">
                AI-vs-Reality Variance Ledger
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
                Real framing and utility collisions logged on-site in West Texas — and the
                parametric spec patches rolled back into the repo.
              </p>
            </div>
            <Link
              href="/projects/cielo-vista-16x32-cabin/"
              className="rounded-md border border-[#D6CFC2] bg-white px-3.5 py-2 text-xs font-semibold text-[#141413] transition-colors hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-[#F5F2EB]"
            >
              Inspect Cielo Vista Ledger &rarr;
            </Link>
          </div>

          <div className="mt-6 grid gap-3.5 md:grid-cols-2">
            {variancePreview.slice(0, 4).map((row) => (
              <div
                key={row.entry_id}
                className="rounded-lg border border-[#E6E0D4] bg-white p-4 text-xs dark:border-zinc-800 dark:bg-[#1C1B19]"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="font-semibold text-[#C2410C] dark:text-amber-400">
                    {row.entry_id} · {row.subsystem}
                  </span>
                  <span className="text-[#166534] dark:text-emerald-400">{row.status}</span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[#57534E] dark:text-zinc-400">
                  <strong className="font-semibold text-[#141413] dark:text-zinc-200">
                    Field:
                  </strong>{" "}
                  {row.field_reality_finding}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#166534] dark:text-emerald-300">
                  <strong>Patch:</strong> {row.field_fix_applied}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modular Snap-On Utility Pods Strip */}
      {pods.length > 0 && (
        <section className="mt-10 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C2410C] dark:text-amber-400">
                <Box className="h-3.5 w-3.5" />
                Snap-Port Subsystems
              </div>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB]">
                Modular Utility Pods
              </h2>
            </div>
            <Link
              href="/pods/"
              className="rounded-md border border-[#D6CFC2] bg-white px-3.5 py-2 text-xs font-semibold text-[#141413] transition-colors hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-[#F5F2EB]"
            >
              Open 3D Pod Inspector &rarr;
            </Link>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {pods.map((pod) => (
              <Link
                key={pod.pod_id}
                href="/pods/"
                className="group overflow-hidden rounded-xl border border-[#E6E0D4] bg-white transition-all hover:border-[#B8B0A0] dark:border-zinc-800 dark:bg-[#1C1B19]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#EAE5DA] bg-[#FAF8F4] dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pod.previewUrl}
                    alt={pod.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="p-4">
                  <div className="text-sm font-semibold text-[#141413] group-hover:text-[#C2410C] dark:text-[#F5F2EB] dark:group-hover:text-amber-400">
                    {pod.name}
                  </div>
                  <div className="mt-2 font-mono text-[11px] text-[#57534E] dark:text-zinc-400">
                    <span className="font-semibold text-[#141413] dark:text-[#F5F2EB]">
                      +{formatCurrency(pod.totalUsd)}
                    </span>
                    <span className="mx-1.5 text-[#C6BFAF]">·</span>
                    <span>{pod.footprintLabel}</span>
                    <span className="mx-1.5 text-[#C6BFAF]">·</span>
                    <span>{pod.portCount} ports</span>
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

"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  Check,
  ChevronDown,
  Github,
  Search,
  SlidersHorizontal,
} from "lucide-react";

const HomeTerlinguaShowcase = dynamic(
  () => import("./HomeTerlinguaShowcase").then((mod) => mod.HomeTerlinguaShowcase),
  {
    ssr: false,
    loading: () => (
      <div className="mt-8 flex h-[430px] items-center justify-center rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] font-mono text-xs text-[#57534E] dark:border-zinc-800 dark:bg-[#161614] dark:text-zinc-400">
        Loading Live Terlingua 3D Site Showcase…
      </div>
    ),
  }
);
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
  const [onlyFieldLogged, setOnlyFieldLogged] = useState(false);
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
    (onlyFieldLogged ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (typeFilter !== "All" && p.type !== typeFilter) return false;
      if (onlyPermitExempt && !p.ircPermitExempt) return false;
      if (onlySoloFeasible && !p.soloFeasible) return false;
      if (onlyDarkSky && !p.darkSkyCompliant) return false;
      if (
        onlyFieldLogged &&
        p.status !== "Built & Proven" &&
        p.status !== "Prototyping"
      ) {
        return false;
      }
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
    onlyFieldLogged,
    query,
  ]);

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Human-First Budget-to-Shelter Hero */}
      <section className="relative overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] px-6 py-8 dark:border-zinc-800 dark:bg-[#161614] sm:px-10 sm:py-11">
        <div className="bg-blueprint-dots pointer-events-none absolute inset-0" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#C2410C] dark:text-amber-400">
              Terlingua-Tested · Open-Source Off-Grid Shelters
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Pick a budget. Get a buildable off-grid shelter.
            </h1>
            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#57534E] dark:text-zinc-400 sm:text-[15px]">
              Every design includes an interactive 3D model, IRC/ASCE structural calculations,
              and a real shopping list priced with all-new materials from West Texas lumber yards —
              refined against our own cabin build in Brewster County.
            </p>

            {/* 2 Clear Hero CTAs + Subtle Agent Link */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/budget/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#C2410C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#141413] dark:bg-[#EA580C] dark:hover:bg-[#F5F2EB] dark:hover:text-[#141413]"
              >
                <Calculator className="h-4 w-4" />
                <span>Start from my budget</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#D6CFC2] bg-white px-4 py-2.5 text-xs font-semibold tracking-wide text-[#141413] transition-colors hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-[#F5F2EB] dark:hover:border-zinc-400"
              >
                <Github className="h-4 w-4" />
                <span>Fork Repo</span>
              </a>
              <Link
                href="/agents/"
                className="px-2 py-2 font-mono text-xs text-[#57534E] underline decoration-[#D6CFC2] underline-offset-4 hover:text-[#141413] dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Submit PRs / Agent Protocol &rarr;
              </Link>
            </div>
          </div>

          {/* Plain-English Architectural Metrics */}
          <div className="grid grid-cols-3 gap-5 border-t border-[#E2DDD2] pt-5 dark:border-zinc-800 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div>
              <div className="whitespace-nowrap font-mono text-xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-2xl">
                $2.6k–33k
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#78716C] dark:text-zinc-400">
                Shell Budgets
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold tracking-tight text-[#166534] dark:text-emerald-400 sm:text-2xl">
                {String(projects.length).padStart(2, "0")}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#78716C] dark:text-zinc-400">
                Full Plans
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold tracking-tight text-[#C2410C] dark:text-amber-400 sm:text-2xl">
                {String(variancePreview.length).padStart(2, "0")}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#78716C] dark:text-zinc-400">
                Field Patches
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Interactive 3D Terlingua Site Showcase */}
      <HomeTerlinguaShowcase />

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
                className={`min-h-[38px] shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                    : "text-[#57534E] hover:bg-[#EAE5DA] hover:text-[#141413] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-[#F5F2EB]"
                }`}
              >
                {t}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setOnlyFieldLogged((v) => !v)}
            className={`min-h-[38px] shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              onlyFieldLogged
                ? "border-[#166534] bg-[#166534] text-white"
                : "border-[#D6CFC2] bg-[#FAF8F4] text-[#141413] hover:border-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            Built &amp; Field-Logged
          </button>
        </div>

        {/* Search + Compact Filters Dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search builds…"
              className="h-10 w-full rounded-md border border-[#D9D3C7] bg-[#FAF8F4] py-1.5 pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#78716C] focus:border-[#141413] focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-[#F5F2EB] dark:focus:border-zinc-500"
            />
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeFilterCount > 0
                  ? "border-[#141413] bg-[#141413] text-[#FAF8F4] dark:border-[#F5F2EB] dark:bg-[#F5F2EB] dark:text-[#141413]"
                  : "border-[#D9D3C7] bg-[#FAF8F4] text-[#141413] hover:border-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 rounded bg-[#C2410C] px-1.5 py-0.5 font-mono text-xs text-white">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {filtersOpen && (
              <div className="absolute right-0 z-30 mt-2 w-64 rounded-lg border border-[#E2DDD2] bg-[#FAF8F4] p-3.5 shadow-lg dark:border-zinc-800 dark:bg-[#1A1A18]">
                <div className="font-mono text-xs uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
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
                    {
                      label: "Built & Field-Logged",
                      checked: onlyFieldLogged,
                      toggle: () => setOnlyFieldLogged((v) => !v),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.toggle}
                      className="flex min-h-[36px] w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-[#141413] hover:bg-[#EAE5DA] dark:text-zinc-200 dark:hover:bg-zinc-800"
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
                  <div className="font-mono text-xs uppercase tracking-wider text-[#78716C] dark:text-zinc-400">
                    Build Status
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ALL_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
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
                      setOnlyFieldLogged(false);
                      setStatusFilter("All");
                    }}
                    className="mt-3 w-full rounded border border-[#D9D3C7] py-2 text-center font-mono text-xs text-[#57534E] hover:border-[#141413] hover:text-[#141413] dark:border-zinc-700 dark:text-zinc-400"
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
              setOnlyFieldLogged(false);
              setQuery("");
            }}
            className="mt-3 min-h-[40px] rounded-md bg-[#141413] px-4 py-2 text-xs font-medium text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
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
                : p.slug === "cielo-vista-16x32-cabin"
                  ? `Terlingua Build · ${p.proofPassed}/${p.proofTotal} PASS`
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
                    className={`absolute left-3 top-3 rounded px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wide backdrop-blur-sm ${
                      isPass
                        ? "bg-[#FAF8F4]/92 text-[#166534] ring-1 ring-[#166534]/20 dark:bg-[#141413]/85 dark:text-emerald-400 dark:ring-emerald-500/30"
                        : "bg-[#FAF8F4]/92 text-[#B45309] ring-1 ring-[#B45309]/25 dark:bg-[#141413]/85 dark:text-amber-400 dark:ring-amber-500/30"
                    }`}
                  >
                    {badgeText}
                  </span>
                </div>

                {/* Card Body: Clean 3-Part Text Stack */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-semibold leading-snug tracking-tight text-[#141413] transition-colors group-hover:text-[#C2410C] dark:text-[#F5F2EB] dark:group-hover:text-amber-400">
                      {p.title}
                    </h2>
                    {p.isFlagship && (
                      <span className="shrink-0 font-mono text-xs font-semibold uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
                        Flagship
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
                    {p.tagline}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="border-t border-[#EAE5DA] pt-3 font-mono text-xs text-[#44403C] dark:border-zinc-800/80 dark:text-zinc-300">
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

      {/* Human Credibility & Real Terlingua Build Story ("About") */}
      <section
        aria-label="About Fieldcraft and Real Terlingua Builds"
        className="mt-16 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C2410C] dark:text-amber-400">
              <Activity className="h-4 w-4" />
              Built in Terlingua, TX by {SITE_CONFIG.builderHandle}
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB]">
              Real desert framing &amp; receipts — not vaporware renders.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#57534E] dark:text-zinc-300">
              Fieldcraft started out of my own off-grid build on Cielo Vista Ranch in Brewster
              County, Texas (plus the 8×8 Mojave dry cabin field prototype). Every time a framing
              prediction hit a real-world collision on site — wet-vent DWV spacing, McCoy&apos;s
              Alpine walk-in lumber stockouts vs. 20-ft bulk special orders, or trailer hitch clearance —
              we logged the receipt delta and patched the parametric model.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/projects/cielo-vista-16x32-cabin/"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#141413] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-zinc-950"
              >
                Inspect Cielo Vista 16×32 &rarr;
              </Link>
              <a
                href={SITE_CONFIG.builderXUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#D6CFC2] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                Follow {SITE_CONFIG.builderHandle} on X
              </a>
              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#D6CFC2] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <Github className="h-3.5 w-3.5" />
                Contributing &amp; Source
              </a>
            </div>
          </div>

          {/* Field Photography Strip */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#E2DDD2] bg-white dark:border-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/projects/desert-micro-shelter/photos/desert-envelope-complete.jpg"
                alt="Completed Mojave 8x8 desert field prototype"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="px-3 py-2 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                Mojave 8×8 completed envelope
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-[#E2DDD2] bg-white dark:border-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/projects/desert-micro-shelter/photos/desert-framing-build.jpg"
                alt="Day 1 desert pier layout and stick framing"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="px-3 py-2 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                Day 1 piers &amp; SYP framing
              </div>
            </div>
          </div>
        </div>

        {/* Closed-Loop Variance Highlights */}
        {variancePreview.length > 0 && (
          <div className="mt-6 grid gap-3.5 border-t border-[#E2DDD2] pt-6 dark:border-zinc-800 md:grid-cols-2">
            {variancePreview.slice(0, 4).map((row) => (
              <div
                key={row.entry_id}
                className="rounded-lg border border-[#E6E0D4] bg-white p-4 text-xs dark:border-zinc-800 dark:bg-[#1C1B19]"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="font-semibold text-[#C2410C] dark:text-amber-400">
                    {row.entry_id} · {row.subsystem}
                  </span>
                  <span className="text-[#166534] dark:text-emerald-400">{row.status}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
                  <strong className="font-semibold text-[#141413] dark:text-zinc-200">
                    Field:
                  </strong>{" "}
                  {row.field_reality_finding}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#166534] dark:text-emerald-300">
                  <strong>Patch:</strong> {row.field_fix_applied}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modular Snap-On Utility Pods Strip */}
      {pods.length > 0 && (
        <section className="mt-10 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#C2410C] dark:text-amber-400">
                <Box className="h-3.5 w-3.5" />
                Snap-Port Subsystems
              </div>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#141413] dark:text-[#F5F2EB]">
                Modular Utility Pods
              </h2>
            </div>
            <Link
              href="/pods/"
              className="inline-flex min-h-[38px] items-center rounded-md border border-[#D6CFC2] bg-white px-3.5 py-2 text-xs font-semibold text-[#141413] transition-colors hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-[#F5F2EB]"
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
                  <div className="mt-2 font-mono text-xs text-[#57534E] dark:text-zinc-400">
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

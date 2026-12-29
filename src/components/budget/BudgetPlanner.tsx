"use client";

import {pair} from '../studio/teepees'
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Box, Check, ExternalLink, Scale, X } from "lucide-react";
import type { ProjectCardSummary } from "@/types/project";
import type { WestTexasYard } from "@/lib/platformData";
import { SITE_CONFIG } from "@/config/site";
import { formatCurrency } from "@/lib/modelUtils";

const BUDGET_PRESETS = [3000, 5000, 10000, 20000, 35000];
const SCALE_MIN = 2500;
const SCALE_MAX = 36000;

export function BudgetPlanner({
  projects,
  yards,
}: {
  projects: ProjectCardSummary[];
  yards: WestTexasYard[];
}) {
  const [budget, setBudget] = useState<number>(10000);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const sortedByCost = useMemo(
    () => [...projects].sort((a, b) => a.shellCostUsd - b.shellCostUsd),
    [projects]
  );

  const { fittingBuilds, nextTierBuilds } = useMemo(() => {
    const fitting = projects
      .filter((p) => p.shellCostUsd <= budget)
      .sort((a, b) => {
        const aPass = a.proofStatus === "PASS" ? 1 : 0;
        const bPass = b.proofStatus === "PASS" ? 1 : 0;
        if (aPass !== bPass) return bPass - aPass;
        return b.shellCostUsd - a.shellCostUsd;
      });

    const nextTier = projects
      .filter((p) => p.shellCostUsd > budget)
      .sort((a, b) => a.shellCostUsd - b.shellCostUsd)
      .slice(0, 3);

    return { fittingBuilds: fitting, nextTierBuilds: nextTier };
  }, [projects, budget]);

  const compareItems = useMemo(
    () =>
      compareSlugs
        .map((slug) => projects.find((p) => p.slug === slug))
        .filter((p): p is ProjectCardSummary => Boolean(p)),
    [compareSlugs, projects]
  );

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const budgetPct = Math.max(
    0,
    Math.min(100, ((budget - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100)
  );
  const hoveredBuild = sortedByCost.find((p) => p.slug === hoveredSlug) || null;

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <a href="/teepees/#costs" className="fc-tent-budget"><img src="/teepees/sleep.webp" alt=""/><span><b>Two teepees on a small budget</b>Price a ${Math.round(pair[0].price)} shade upgrade or a ${Math.round(pair[1].price)} sleep kit with materials you already own.</span><u>See kit costs</u></a>
      {/* Header */}
      <section className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#C2410C] dark:text-amber-400">
          All-New Materials · West Texas Yard Pricing
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-4xl">
          What can you build for your budget?
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E] dark:text-zinc-400">
          Enter a budget to compare the estimated cost of shell materials for up to three designs. Cielo Vista pricing covers the archived gable version.
          The estimates cover the original shells. Custom finishes, furnishings, labor and site work may cost extra.
        </p>
      </section>

      {/* Budget Input Control Bar + Visual Scale Timeline */}
      <section
        aria-label="Material budget input"
        className="mt-6 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614] sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="budget-slider"
                className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200"
              >
                All-New Material Budget (USD)
              </label>

              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-[#57534E] dark:text-zinc-400">
                  $
                </span>
                <input
                  aria-label="Material budget amount in dollars"
                  type="number"
                  min={2500}
                  max={40000}
                  step={500}
                  value={budget}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val)) setBudget(Math.max(0, val));
                  }}
                  className="h-10 w-32 rounded-md border border-[#D6CFC2] bg-white px-3 font-mono text-base font-bold text-[#C2410C] focus:border-[#141413] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-amber-400"
                />
              </div>
            </div>

            {/* Visual Structure Cost Spectrum Bar (Desktop/Tablet) */}
            <div className="hidden rounded-lg border border-[#E2DDD2] bg-white px-4 pb-3 pt-4 dark:border-zinc-800 dark:bg-zinc-900/60 sm:block">
              <div className="mb-2 flex items-center justify-between font-mono text-xs text-[#57534E] dark:text-zinc-400">
                <span>Catalog Budget Spectrum ($2.5k → $35k)</span>
                <span className="text-[#141413] dark:text-zinc-200">
                  {hoveredBuild
                    ? `${hoveredBuild.title} · ${formatCurrency(hoveredBuild.shellCostUsd)}`
                    : "Click any dot to snap budget"}
                </span>
              </div>

              <div className="relative h-7">
                {/* Base Rail + Active In-Budget Fill */}
                <div className="absolute left-0 right-0 top-3 h-1.5 rounded-full bg-[#EAE5DA] dark:bg-zinc-800" />
                <div
                  className="absolute left-0 top-3 h-1.5 rounded-full bg-[#166534] transition-all duration-200"
                  style={{ width: `${budgetPct}%` }}
                />

                {/* 15 Structure Markers */}
                {sortedByCost.map((p) => {
                  const pct = Math.max(
                    1,
                    Math.min(99, ((p.shellCostUsd - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100)
                  );
                  const inBudget = p.shellCostUsd <= budget;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => setBudget(Math.ceil(p.shellCostUsd / 500) * 500)}
                      onMouseEnter={() => setHoveredSlug(p.slug)}
                      onMouseLeave={() => setHoveredSlug(null)}
                      onFocus={() => setHoveredSlug(p.slug)}
                      onBlur={() => setHoveredSlug(null)}
                      aria-label={`${p.title} (${formatCurrency(p.shellCostUsd)})`}
                      title={`${p.title} — ${formatCurrency(p.shellCostUsd)}`}
                      style={{ left: `${pct}%` }}
                      className={`absolute top-1.5 -ml-2 h-4 w-4 rounded-full border-2 transition-transform hover:scale-125 ${
                        inBudget
                          ? "border-white bg-[#166534] shadow-xs dark:border-zinc-900"
                          : "border-white bg-[#B8B0A0] dark:border-zinc-900 dark:bg-zinc-600"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <input
              id="budget-slider"
              type="range"
              min={2500}
              max={40000}
              step={500}
              value={Math.min(40000, Math.max(2500, budget))}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="h-2.5 w-full cursor-pointer accent-[#C2410C]"
            />

            <div className="flex flex-wrap items-center gap-2">
              {BUDGET_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBudget(val)}
                  className={`min-h-[38px] rounded-md border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                    budget === val
                      ? "border-[#141413] bg-[#141413] text-[#FAF8F4] dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                      : "border-[#D6CFC2] bg-white text-[#44403C] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  ${(val / 1000).toFixed(0)}k
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E2DDD2] pt-4 dark:border-zinc-800 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div className="font-mono text-2xl font-bold text-[#141413] dark:text-[#F5F2EB]">
              {fittingBuilds.length} of {projects.length} structures
            </div>
            <div className="mt-0.5 text-xs text-[#57534E] dark:text-zinc-400">
              fit your {formatCurrency(budget)} budget (all-new materials)
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Comparison Sheet (Shown when 2-3 builds selected) */}
      {compareItems.length >= 2 && (
        <section
          aria-label="Side-by-side structure comparison"
          className="mt-6 overflow-hidden rounded-xl border border-[#C2410C]/40 bg-[#FAF8F4] dark:border-amber-700/60 dark:bg-[#161614]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2] bg-[#F2EFE8] px-5 py-3 dark:border-zinc-800 dark:bg-zinc-900/80">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
              <Scale className="h-4 w-4" />
              <span>Side-by-Side Structure Comparison ({compareItems.length} Selected)</span>
            </div>
            <button
              type="button"
              onClick={() => setCompareSlugs([])}
              className="inline-flex items-center gap-1 rounded border border-[#D6CFC2] bg-white px-2.5 py-1 font-mono text-xs text-[#44403C] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>

          <div className="overflow-x-auto bg-white dark:bg-[#161614]">
            <table className="w-full min-w-[620px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DDD2] dark:border-zinc-800">
                  <th className="w-36 px-4 py-3 font-mono uppercase text-[#57534E] dark:text-zinc-400">
                    Metric
                  </th>
                  {compareItems.map((p) => (
                    <th key={p.slug} className="px-4 py-3 text-sm font-semibold text-[#141413] dark:text-[#F5F2EB]">
                      <Link href={`/projects/${p.slug}/`} className="hover:text-[#C2410C] hover:underline">
                        {p.title}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE5DA] font-mono dark:divide-zinc-800">
                <tr>
                  <td className="px-4 py-2.5 text-[#57534E] dark:text-zinc-400">All-New Materials</td>
                  {compareItems.map((p) => (
                    <td key={p.slug} className="px-4 py-2.5 font-bold text-[#C2410C] dark:text-amber-400">
                      {formatCurrency(p.shellCostUsd)} (${p.shellPerSqFtUsd.toFixed(0)}/sf)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#57534E] dark:text-zinc-400">Footprint</td>
                  {compareItems.map((p) => (
                    <td key={p.slug} className="px-4 py-2.5 text-[#141413] dark:text-zinc-200">
                      {p.footprintSqFt} sf ({p.dimensionsLabel})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#57534E] dark:text-zinc-400">Est. Build Time</td>
                  {compareItems.map((p) => (
                    <td key={p.slug} className="px-4 py-2.5 text-[#141413] dark:text-zinc-200">
                      {p.buildTimeHours} hrs · {p.bomLineCount} BOM lines
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#57534E] dark:text-zinc-400">Code Checks</td>
                  {compareItems.map((p) => (
                    <td key={p.slug} className="px-4 py-2.5 text-[#166534] dark:text-emerald-400">
                      {p.proofPassed}/{p.proofTotal} {p.proofStatus}
                      {p.maxDcr !== null ? ` · DCR ${p.maxDcr.toFixed(2)}` : ""}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#57534E] dark:text-zinc-400">3D &amp; BOM</td>
                  {compareItems.map((p) => (
                    <td key={p.slug} className="px-4 py-2.5">
                      <Link
                        href={`/projects/${p.slug}/`}
                        className="inline-flex items-center gap-1 font-sans font-semibold text-[#141413] underline hover:text-[#C2410C] dark:text-zinc-100"
                      >
                        Open Blueprint &rarr;
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {compareItems.length === 1 && (
        <div className="mt-4 rounded-lg border border-[#E2DDD2] bg-[#FAF8F4] px-4 py-2.5 font-mono text-xs text-[#57534E] dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
          Comparing <strong>{compareItems[0].title}</strong> — click <strong>Compare</strong> on 1 or 2 more structures below to view side-by-side metrics.
        </div>
      )}

      {/* Structures Fitting Within Budget */}
      <section className="mt-8">
        {fittingBuilds.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6CFC2] bg-[#FAF8F4] p-10 text-center dark:border-zinc-800 dark:bg-[#161614]">
            <p className="text-sm font-medium text-[#141413] dark:text-zinc-200">
              No full shelter assemblies sit under {formatCurrency(budget)}.
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-zinc-400">
              Our smallest verified structure (Mojave 8×8 Micro-Shelter) starts at $2,595 in all-new lumber and hardware.
            </p>
            <button
              type="button"
              onClick={() => setBudget(3000)}
              className="mt-4 min-h-[40px] rounded-md bg-[#141413] px-4 py-2 text-xs font-semibold text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
            >
              Jump to $3,000
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {fittingBuilds.map((p, idx) => {
              const headroom = budget - p.shellCostUsd;
              const isCompared = compareSlugs.includes(p.slug);
              return (
                <div
                  key={p.slug}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-[#FAF8F4] transition-all hover:shadow-sm dark:bg-[#161614] ${
                    isCompared
                      ? "border-[#C2410C] ring-1 ring-[#C2410C]/40"
                      : "border-[#E2DDD2] hover:border-[#B8B0A0] dark:border-zinc-800"
                  }`}
                >
                  <Link
                    href={`/projects/${p.slug}/`}
                    className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#EAE5DA] bg-[#FAF8F4] dark:border-zinc-800"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.thumbnailUrl}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <span className="absolute left-3 top-3 rounded bg-[#166534] px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
                      {idx === 0 ? "Best Fit" : "In Budget"}
                    </span>
                    <span className="absolute right-3 top-3 rounded bg-[#FAF8F4]/92 px-2 py-0.5 font-mono text-xs font-medium text-[#141413] ring-1 ring-black/10 dark:bg-[#141413]/85 dark:text-zinc-100">
                      {formatCurrency(headroom)} under budget
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-base font-semibold text-[#141413] dark:text-[#F5F2EB]">
                      {p.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
                      {p.tagline}
                    </p>

                    <div className="mt-4 font-mono text-xs text-[#44403C] dark:text-zinc-300">
                      <span>{p.footprintSqFt} sf</span>
                      <span className="mx-1.5 text-[#C6BFAF]">·</span>
                      <span className="font-bold text-[#C2410C] dark:text-amber-400">
                        {formatCurrency(p.shellCostUsd)}
                      </span>{" "}
                      <span>(${p.shellPerSqFtUsd.toFixed(0)}/sf)</span>
                      <span className="mx-1.5 text-[#C6BFAF]">·</span>
                      <span>
                        {p.proofPassed}/{p.proofTotal} {p.proofStatus}
                      </span>
                    </div>

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Link
                        href={`/projects/${p.slug}/`}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#141413] px-3 py-2 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>Explore in 3D &amp; BOM</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.slug)}
                        className={`inline-flex min-h-[40px] items-center gap-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          isCompared
                            ? "border-[#C2410C] bg-[#C2410C] text-white"
                            : "border-[#D6CFC2] bg-white text-[#44403C] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                        }`}
                      >
                        {isCompared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                        <span>{isCompared ? "Added" : "Compare"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Next Tier Up (Stretch Budgets) */}
      {nextTierBuilds.length > 0 && (
        <section className="mt-12 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4]/70 p-6 dark:border-zinc-800 dark:bg-[#161614]/70">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-zinc-400">
            Next Tier Up (Stretch Budgets Above {formatCurrency(budget)})
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {nextTierBuilds.map((p) => {
              const over = p.shellCostUsd - budget;
              return (
                <Link
                  key={p.slug}
                  href={`/projects/${p.slug}/`}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[#E2DDD2] bg-white opacity-90 transition hover:border-[#141413] hover:opacity-100 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#EAE5DA] bg-[#FAF8F4] dark:border-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.thumbnailUrl} alt={p.title} className="h-full w-full object-cover" />
                    <span className="absolute left-2.5 top-2.5 rounded bg-[#141413]/85 px-2 py-0.5 font-mono text-xs font-medium text-amber-300">
                      +{formatCurrency(over)} over budget
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="text-sm font-semibold text-[#141413] group-hover:text-[#C2410C] dark:text-zinc-100">
                      {p.title}
                    </div>
                    <div className="mt-1.5 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                      {p.footprintSqFt} sf · {formatCurrency(p.shellCostUsd)} (${p.shellPerSqFtUsd.toFixed(0)}/sf)
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Grounded West Texas New-Material Yards Strip */}
      {yards.length > 0 && (
        <section className="mt-10 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
                West Texas All-New Supply Yards ({yards.length} Regional Sources)
              </h2>
              <p className="mt-0.5 text-xs text-[#57534E] dark:text-zinc-400">
                BOM estimates above are priced from new stock at McCoy&apos;s Alpine and Permian Basin steel &amp; roofing yards.
              </p>
            </div>
            <a
              href={SITE_CONFIG.githubIssuesUrl}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-xs text-[#C2410C] underline dark:text-amber-400"
            >
              Add local yards on GitHub &rarr;
            </a>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {yards.slice(0, 6).map((y) => (
              <div
                key={y.supplier}
                className="rounded-lg border border-[#E2DDD2] bg-white p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                <div className="flex items-start justify-between gap-2 font-semibold text-[#141413] dark:text-zinc-100">
                  <span>{y.supplier}</span>
                  {y.sourceUrl && (
                    <a
                      href={y.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${y.supplier}`}
                      className="text-[#C2410C] dark:text-amber-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <div className="mt-1 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                  {y.cityAddress} · {y.phone}
                </div>
                <p className="mt-1 text-xs text-[#57534E] dark:text-zinc-400">
                  {y.stockFocus}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

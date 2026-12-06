"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  MapPin,
  Sparkles,
} from "lucide-react";
import type { ProjectCardSummary, RegionsData, UtilityPod } from "@/types/project";
import type { WestTexasYard } from "@/lib/platformData";
import { SITE_CONFIG } from "@/config/site";
import { formatCurrency } from "@/lib/modelUtils";

type UseCaseId = "all" | "weekend" | "fulltime" | "exempt" | "shade";

const USE_CASES: { id: UseCaseId; label: string }[] = [
  { id: "all", label: "Any Use Case" },
  { id: "exempt", label: "Permit-Exempt (≤200 sf)" },
  { id: "weekend", label: "Weekend Dry Cabin" },
  { id: "fulltime", label: "Full-Time Off-Grid" },
  { id: "shade", label: "Solar Shade / Carport" },
];

const BUDGET_PRESETS = [5000, 10000, 20000, 35000];

export function BudgetPlanner({
  projects,
  pods,
  regionsData,
  yards,
}: {
  projects: ProjectCardSummary[];
  pods: UtilityPod[];
  regionsData: RegionsData;
  yards: WestTexasYard[];
}) {
  const [budget, setBudget] = useState<number>(12000);
  const [useCase, setUseCase] = useState<UseCaseId>("all");
  const [zip, setZip] = useState<string>("79852");
  const [surplusPct, setSurplusPct] = useState<number>(20);
  const [selectedPodIds, setSelectedPodIds] = useState<Record<string, boolean>>({});
  const [focusedSlug, setFocusedSlug] = useState<string | null>(null);

  const togglePod = (id: string) => {
    setSelectedPodIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const activePods = useMemo(
    () => pods.filter((p) => selectedPodIds[p.pod_id]),
    [pods, selectedPodIds]
  );

  const podsCost = useMemo(
    () => activePods.reduce((s, p) => s + p.bom_summary.total_usd, 0),
    [activePods]
  );

  // Honest 5-digit ZIP validation (never falls back to West Texas for invalid/unknown ZIPs)
  const cleanedZip = zip.trim();
  const isValidZip = /^\d{5}$/.test(cleanedZip);
  const matchedRegion = isValidZip
    ? regionsData.regions.find((r) => r.zip_prefixes.includes(cleanedZip.slice(0, 3))) || null
    : null;

  // Compute adjusted pricing with West Texas surplus savings (up to ~35% effective discount at 60% surplus mix)
  const surplusMultiplier = 1 - (surplusPct / 100) * 0.55;

  const evaluated = useMemo(() => {
    return projects
      .filter((p) => {
        if (useCase === "exempt") return p.ircPermitExempt;
        if (useCase === "weekend") return p.category === "dry_cabin";
        if (useCase === "fulltime") {
          return (
            p.category === "off_grid_cabin" ||
            p.category === "sculpture" ||
            p.footprintSqFt >= 280
          );
        }
        if (useCase === "shade") return p.category === "utility_shed";
        return true;
      })
      .map((p) => {
        const retailTotal = p.shellCostUsd + podsCost;
        const surplusTotal = Math.round((p.shellCostUsd * surplusMultiplier + podsCost * (1 - (surplusPct / 100) * 0.25)) * 100) / 100;
        const savingsUsd = Math.max(0, retailTotal - surplusTotal);
        const fits = surplusTotal <= budget;
        const headroom = budget - surplusTotal;

        const windCompatible = matchedRegion ? p.windMph >= matchedRegion.wind_v_ult_mph : null;

        return {
          project: p,
          retailTotal,
          surplusTotal,
          savingsUsd,
          fits,
          headroom,
          windCompatible,
        };
      })
      .sort((a, b) => {
        if (a.fits !== b.fits) return a.fits ? -1 : 1;
        if (a.fits && b.fits) {
          // Prefer PASS builds with highest square footage + value inside budget
          const aPass = a.project.proofStatus === "PASS" ? 1 : 0;
          const bPass = b.project.proofStatus === "PASS" ? 1 : 0;
          if (aPass !== bPass) return bPass - aPass;
          return b.surplusTotal - a.surplusTotal;
        }
        return a.surplusTotal - b.surplusTotal;
      });
  }, [projects, useCase, podsCost, surplusMultiplier, surplusPct, budget, matchedRegion]);

  const fittingBuilds = evaluated.filter((e) => e.fits);
  const selectedEntry =
    evaluated.find((e) => e.project.slug === focusedSlug) || fittingBuilds[0] || evaluated[0] || null;

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#C2410C] dark:text-amber-400">
          Budget-to-Shelter Planner · West Texas Yard + Surplus Model
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-4xl">
          Start from your budget, site ZIP, and surplus mix.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E] dark:text-zinc-400">
          Dial in your cash budget, how much salvaged or auction material you plan to source, and
          optional snap-on utility pods. Right now pricing is anchored to live West Texas yards
          (McCoy&apos;s Alpine + Permian Basin steel suppliers).
        </p>
      </section>

      {/* Controls Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Inputs */}
        <section className="space-y-5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614] lg:col-span-5">
          {/* 1. Target Budget */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="budget-slider" className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
                1. Total Material Budget
              </label>
              <span className="font-mono text-lg font-bold text-[#C2410C] dark:text-amber-400">
                {formatCurrency(budget)}
              </span>
            </div>
            <input
              id="budget-slider"
              type="range"
              min={2500}
              max={55000}
              step={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer accent-[#C2410C]"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {BUDGET_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBudget(val)}
                  className={`min-h-[36px] rounded-md border px-3 py-1 font-mono text-xs font-medium ${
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

          {/* 2. Use Case */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
              2. Intended Use
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {USE_CASES.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUseCase(u.id)}
                  className={`min-h-[38px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    useCase === u.id
                      ? "border-[#141413] bg-[#141413] text-[#FAF8F4] dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                      : "border-[#D6CFC2] bg-white text-[#44403C] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Surplus & Auction Mix Slider */}
          <div className="rounded-lg border border-[#E2DDD2] bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="surplus-slider" className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
                <Sparkles className="h-4 w-4 text-[#C2410C]" />
                <span>3. Surplus &amp; Auction Mix</span>
              </label>
              <span className="font-mono text-sm font-bold text-[#166534] dark:text-emerald-400">
                {surplusPct}%
              </span>
            </div>
            <input
              id="surplus-slider"
              type="range"
              min={0}
              max={60}
              step={5}
              value={surplusPct}
              onChange={(e) => setSurplusPct(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer accent-[#166534]"
            />
            <p className="mt-2 text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
              {surplusPct === 0
                ? "0% = Full retail/special-order McCoy's Alpine & local steel yard baseline."
                : `${surplusPct}% = Sourcing scratch-and-dent glazing, metal seconds, and auction PV while keeping structural fasteners & primary lumber new from yards.`}
            </p>
          </div>

          {/* 4. Site ZIP Validator (Strict, No False PASS) */}
          <div className="rounded-lg border border-[#E2DDD2] bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="budget-zip" className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
                <MapPin className="h-4 w-4 text-[#C2410C]" />
                <span>4. Build Site ZIP</span>
              </label>
              <input
                id="budget-zip"
                value={zip}
                onChange={(e) => setZip(e.target.value)}
                maxLength={5}
                inputMode="numeric"
                placeholder="79852"
                className="h-10 w-28 rounded-md border border-[#D6CFC2] bg-[#FAF8F4] px-3 font-mono text-xs font-semibold text-[#141413] dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div className="mt-2.5 text-xs">
              {!isValidZip ? (
                <div className="flex items-start gap-2 rounded bg-[#F2EFE8] p-2.5 text-[#57534E] dark:bg-zinc-950 dark:text-zinc-300">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Enter a valid 5-digit US ZIP code (e.g. 79852 for Terlingua / Brewster County).</span>
                </div>
              ) : matchedRegion ? (
                <div className="flex items-start gap-2 rounded bg-emerald-50 p-2.5 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#166534] dark:text-emerald-400" />
                  <div>
                    <strong>{matchedRegion.label}</strong> · {matchedRegion.wind_v_ult_mph} mph wind ·{" "}
                    {matchedRegion.ground_snow_psf} psf snow · Zone {matchedRegion.iecc_zone}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50 p-2.5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <span>
                    <strong>Region not covered yet (ZIP {cleanedZip}).</strong> Yard pricing below stays anchored to West Texas — check exact wind/snow loads at{" "}
                    <a href="https://ascehazardtool.org/" target="_blank" rel="noreferrer" className="underline">
                      ascehazardtool.org
                    </a>.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 5. Optional Snap-On Utility Pods */}
          {pods.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
                5. Include Off-Grid Utility Pods ({activePods.length} selected · +{formatCurrency(podsCost)})
              </div>
              <div className="mt-2 space-y-2">
                {pods.map((pod) => {
                  const checked = Boolean(selectedPodIds[pod.pod_id]);
                  return (
                    <button
                      key={pod.pod_id}
                      type="button"
                      onClick={() => togglePod(pod.pod_id)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        checked
                          ? "border-[#C2410C] bg-amber-50/70 dark:border-amber-500 dark:bg-amber-950/30"
                          : "border-[#E2DDD2] bg-white hover:border-[#B8B0A0] dark:border-zinc-800 dark:bg-zinc-900"
                      }`}
                    >
                      <span className="font-medium text-[#141413] dark:text-zinc-100">
                        {pod.name}
                      </span>
                      <span className="flex items-center gap-2 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                        <span>+{formatCurrency(pod.bom_summary.total_usd)}</span>
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            checked ? "border-[#C2410C] bg-[#C2410C] text-white" : "border-[#C6BFAF]"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right: Matching Builds & Buy-List Strategy */}
        <section className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#141413] dark:text-[#F5F2EB]">
                {fittingBuilds.length > 0
                  ? `${fittingBuilds.length} Shelter${fittingBuilds.length === 1 ? "" : "s"} Inside ${formatCurrency(budget)}`
                  : `Closest Shelters Above ${formatCurrency(budget)}`}
              </h2>
              <span className="font-mono text-xs text-[#57534E] dark:text-zinc-400">
                West Texas Yard vs. {surplusPct}% Surplus Estimate
              </span>
            </div>

            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {evaluated.slice(0, 6).map((entry, idx) => {
                const { project: p, retailTotal, surplusTotal, savingsUsd, fits } = entry;
                const isSelected = selectedEntry?.project.slug === p.slug;
                return (
                  <div
                    key={p.slug}
                    onClick={() => setFocusedSlug(p.slug)}
                    className={`cursor-pointer overflow-hidden rounded-xl border bg-white transition-all dark:bg-zinc-900/70 ${
                      isSelected
                        ? "border-[#C2410C] ring-1 ring-[#C2410C]/40"
                        : "border-[#E2DDD2] hover:border-[#B8B0A0] dark:border-zinc-800"
                    }`}
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#EAE5DA] bg-[#FAF8F4] dark:border-zinc-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.thumbnailUrl} alt={p.title} className="h-full w-full object-cover" />
                      <span
                        className={`absolute left-2.5 top-2.5 rounded px-2 py-0.5 font-mono text-xs font-semibold ${
                          fits
                            ? "bg-[#166534] text-white"
                            : "bg-[#141413]/85 text-amber-300"
                        }`}
                      >
                        {fits ? (idx === 0 ? "Best Fit" : "In Budget") : `+${formatCurrency(-entry.headroom)} over`}
                      </span>
                    </div>

                    <div className="p-4">
                      <div className="text-sm font-semibold text-[#141413] dark:text-zinc-50">
                        {p.title}
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                        {p.footprintSqFt} sf · {p.proofPassed}/{p.proofTotal} {p.proofStatus}
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between border-t border-[#EAE5DA] pt-2.5 font-mono text-xs dark:border-zinc-800">
                        <div>
                          <span className="text-sm font-bold text-[#C2410C] dark:text-amber-400">
                            {formatCurrency(surplusTotal)}
                          </span>
                          {savingsUsd > 25 && (
                            <span className="ml-1.5 text-xs text-[#57534E] line-through dark:text-zinc-500">
                              {formatCurrency(retailTotal)}
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/projects/${p.slug}/`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-semibold text-[#141413] hover:text-[#C2410C] dark:text-zinc-100"
                        >
                          3D + Calcs <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sourcing Strategy: Surplus/Auction vs. Local West Texas Yards */}
          {selectedEntry && (
            <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
                    Shopping &amp; Sourcing Plan · {selectedEntry.project.title}
                  </div>
                  <p className="mt-1 text-xs text-[#57534E] dark:text-zinc-400">
                    Est. {formatCurrency(selectedEntry.surplusTotal)} ({surplusPct}% surplus mix vs.{" "}
                    {formatCurrency(selectedEntry.retailTotal)} all-new West Texas yard baseline).
                  </p>
                </div>
                <Link
                  href={`/projects/${selectedEntry.project.slug}/`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#141413] px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-zinc-950"
                >
                  <Box className="h-3.5 w-3.5" />
                  Open Full BOM &amp; 3D Model
                </Link>
              </div>

              <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2DDD2] bg-white dark:border-zinc-800 dark:bg-zinc-900/60">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2DDD2] font-mono text-xs uppercase text-[#57534E] dark:border-zinc-800 dark:text-zinc-400">
                      <th className="px-3 py-2.5">Material Bucket</th>
                      <th className="px-3 py-2.5">Local West TX Yard</th>
                      <th className="px-3 py-2.5">Surplus / Auction Channel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE5DA] dark:divide-zinc-800">
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-[#141413] dark:text-zinc-100">
                        20-ft Framing Lumber &amp; OSB
                      </td>
                      <td className="px-3 py-2.5 text-[#44403C] dark:text-zinc-300">
                        McCoy&apos;s Alpine Special-Order ($13.93 / 20&apos; stick vs $19+ walk-in)
                      </td>
                      <td className="px-3 py-2.5 text-[#166534] dark:text-emerald-400">
                        ~10% cull rack / pallet bundle savings; buy primary joists graded new
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-[#141413] dark:text-zinc-100">
                        Windows, Doors &amp; Polycarbonate
                      </td>
                      <td className="px-3 py-2.5 text-[#44403C] dark:text-zinc-300">
                        Regional glass &amp; Alpine stock IGUs (Low-SHGC ≤0.25)
                      </td>
                      <td className="px-3 py-2.5 text-[#166534] dark:text-emerald-400">
                        40–55% off via Alpine/Odessa FB Marketplace &amp; scratch-and-dent misorders
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-[#141413] dark:text-zinc-100">
                        26-ga Metal Roofing &amp; Steel
                      </td>
                      <td className="px-3 py-2.5 text-[#44403C] dark:text-zinc-300">
                        Mueller (Odessa/Anthony), Shamrock &amp; Affinity Steel
                      </td>
                      <td className="px-3 py-2.5 text-[#166534] dark:text-emerald-400">
                        25–35% off via Odessa metal seconds, remnant purlins &amp; El Paso mill drops
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-[#141413] dark:text-zinc-100">
                        Simpson Connectors &amp; Concrete
                      </td>
                      <td className="px-3 py-2.5 text-[#44403C] dark:text-zinc-300">
                        McCoy&apos;s Alpine &amp; Brewster County aggregate haulers
                      </td>
                      <td className="px-3 py-2.5 text-[#57534E] dark:text-zinc-400">
                        Keep 100% new/spec-grade — never substitute unrated structural ties
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Verified Local Yards Directory */}
              {yards.length > 0 && (
                <div className="mt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-zinc-200">
                      Grounded West Texas Yards ({yards.length} Verified Suppliers)
                    </h3>
                    <a
                      href={SITE_CONFIG.githubIssuesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-xs text-[#C2410C] underline dark:text-amber-400"
                    >
                      Add yards for another state on GitHub &rarr;
                    </a>
                  </div>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    {yards.slice(0, 6).map((y) => (
                      <div
                        key={y.supplier}
                        className="rounded-lg border border-[#E2DDD2] bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/60"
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
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

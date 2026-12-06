import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AlertTriangle, Award, Github, Layers, Target, Trophy } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { loadLeaderboardData, loadRootMarkdown } from "@/lib/platformData";
import { humanizeCheckId } from "@/lib/modelUtils";
import { ProofStatusBadge } from "@/components/ProofStatusBadge";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

export const metadata = {
  title: "Stratified AI Design Bounty Leaderboard & Benchmark",
  description:
    "All 15 verified Fieldcraft buildings stratified across Conditioned Dwellings, Permit-Exempt Dry Cabins, and Unconditioned Shade Structures.",
};

export default function LeaderboardPage() {
  const lb = loadLeaderboardData();
  const benchmarkMd = loadRootMarkdown("BENCHMARK.md");

  const classes = lb.classes || [
    {
      id: "conditioned_dwelling",
      label: "Class A — Conditioned Off-Grid Dwellings",
      description: "Enclosed, insulated cabins, haciendas, domes, towers, and steel observatories (>200 sq ft).",
    },
    {
      id: "permit_exempt_dry_cabin",
      label: "Class B — Permit-Exempt Dry Cabins (IRC R105.2 ≤200 sf)",
      description: "Compact single-module dry shelters engineered under the 200 sq ft IRC R105.2 exemption threshold.",
    },
    {
      id: "shade_utility",
      label: "Class C — Unconditioned Shade & Utility Structures",
      description: "Open-air solar ramadas, carports, and unconditioned shade frames.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              {lb.generated_by}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-4xl">
              Stratified Design Leaderboard ({lb.entries.length} Buildings)
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#57534E] dark:text-zinc-400">
              Only 100% PASS assemblies are ranked (#1, #2, …) in descending score order within
              their structural class using Shell $/sq ft, governing member DCR margin, IECC
              completeness, lift weight, and cutlist waste.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={SITE_CONFIG.githubNewPrUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
            >
              <Github className="h-3.5 w-3.5" />
              Submit PR on GitHub
            </a>
            <Link
              href="/agents/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D6CFC2] bg-white px-3.5 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              Agent Protocol
            </Link>
          </div>
        </div>
      </section>

      {/* Stratified Leaderboard Tables (Class A / B / C) */}
      <div className="mt-8 space-y-8">
        {classes.map((cls) => {
          const classRows = lb.entries.filter((e) => e.building_class === cls.id);
          if (classRows.length === 0) return null;

          const rankedRows = classRows
            .filter((e) => e.proof_status === "PASS")
            .sort((a, b) => b.score_100 - a.score_100);
          const unrankedRows = classRows
            .filter((e) => e.proof_status !== "PASS")
            .sort((a, b) => b.score_100 - a.score_100);

          return (
            <section
              key={cls.id}
              className="overflow-hidden rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] dark:border-zinc-800 dark:bg-[#161614]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2] bg-[#F2EFE8] px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/70">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Layers className="h-4 w-4 text-[#C2410C] dark:text-amber-400" />
                    <h2 className="text-sm font-bold tracking-tight text-[#141413] dark:text-[#F5F2EB]">
                      {cls.label}
                    </h2>
                    <span className="rounded bg-[#E5DFD2] px-2 py-0.5 font-mono text-xs font-semibold text-[#44403C] dark:bg-zinc-800 dark:text-zinc-300">
                      {rankedRows.length} ranked
                      {unrankedRows.length > 0 ? ` · ${unrankedRows.length} pending` : ""}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#57534E] dark:text-zinc-400">
                    {cls.description}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead className="bg-[#141413] font-mono text-xs uppercase tracking-wider text-[#FAF8F4] dark:bg-zinc-900">
                    <tr>
                      <th className="px-4 py-2.5">Rank</th>
                      <th className="px-4 py-2.5">Building Assembly</th>
                      <th className="px-4 py-2.5 text-right">Area</th>
                      <th className="px-4 py-2.5 text-right">Shell Cost</th>
                      <th className="px-4 py-2.5 text-right">Shell $/sf</th>
                      <th className="px-4 py-2.5">Governing DCR</th>
                      <th className="px-4 py-2.5">Code Status</th>
                      <th className="px-4 py-2.5 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE5DA] bg-white dark:divide-zinc-900 dark:bg-[#161614]">
                    {rankedRows.map((r, i) => (
                      <tr
                        key={r.slug}
                        className="transition-colors hover:bg-[#FAF8F4] dark:hover:bg-zinc-900/50"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#141413] dark:text-zinc-100">
                          #{i + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/projects/${r.slug}/`}
                              className="text-sm font-semibold text-[#141413] hover:text-[#C2410C] hover:underline dark:text-zinc-50 dark:hover:text-amber-400"
                            >
                              {r.name}
                            </Link>
                            {r.is_flagship && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                                FLAGSHIP
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                            {r.trailer_trips} trailer trip
                            {r.trailer_trips === 1 ? "" : "s"}
                            {r.turnkey_cost_usd
                              ? ` · Turnkey $${r.turnkey_cost_usd.toLocaleString("en-US")}`
                              : ""}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[#44403C] dark:text-zinc-300">
                          {r.footprint_sqft} sf
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[#44403C] dark:text-zinc-300">
                          ${r.cost_usd.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#C2410C] dark:text-amber-400">
                          ${r.cost_per_sqft.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <div className="font-semibold text-[#141413] dark:text-zinc-100">
                            {r.max_dcr.toFixed(3)}
                          </div>
                          <div className="text-xs text-[#57534E] dark:text-zinc-400">
                            {humanizeCheckId(r.governing_check_id)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <ProofStatusBadge
                            status={r.proof_status}
                            passed={r.proof_passed}
                            total={r.proof_total}
                            compact
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-sm font-bold text-[#141413] dark:text-zinc-50">
                          {r.score_100.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {unrankedRows.length > 0 && (
                <div className="border-t border-amber-300/70 bg-amber-50/50 px-5 py-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Pending Code Verification (Unranked until 100% PASS)</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {unrankedRows.map((r) => (
                      <div
                        key={r.slug}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-3.5 py-2.5 text-xs dark:border-amber-900/60 dark:bg-zinc-900/70"
                      >
                        <div>
                          <Link
                            href={`/projects/${r.slug}/`}
                            className="font-semibold text-[#141413] hover:text-[#C2410C] hover:underline dark:text-zinc-100"
                          >
                            {r.name}
                          </Link>
                          <div className="mt-0.5 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                            {r.footprint_sqft} sf · ${r.cost_usd.toLocaleString("en-US", { maximumFractionDigits: 0 })} ($
                            {r.cost_per_sqft.toFixed(2)}/sf) · Raw Score {r.score_100.toFixed(1)} (excluded from class rank while WARN)
                          </div>
                        </div>
                        <ProofStatusBadge
                          status={r.proof_status}
                          passed={r.proof_passed}
                          warned={1}
                          total={r.proof_total}
                          compact
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Auditable Open AI Agent Bounties */}
      {lb.open_bounties?.length > 0 && (
        <section className="mt-10 space-y-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[#C2410C]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
              Open AI Agent Design Bounties (Audited Against Live Catalog Baselines)
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {lb.open_bounties.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 dark:border-zinc-800 dark:bg-[#161614]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#57534E] dark:text-zinc-400">{b.id}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                    {b.status}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#141413] dark:text-zinc-50">
                  {b.title}
                </h3>
                <p className="mt-2 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                  Current catalog baseline:{" "}
                  {b.baseline_slug ? (
                    <Link
                      href={`/projects/${b.baseline_slug}/`}
                      className="font-semibold text-[#C2410C] underline dark:text-amber-400"
                    >
                      {b.current_best}
                    </Link>
                  ) : (
                    <strong className="text-[#141413] dark:text-zinc-200">{b.current_best}</strong>
                  )}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5-Tier Architecture Benchmark Rubric */}
      {benchmarkMd && (
        <section className="mt-10 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
          <div className="mb-4 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
            <Award className="h-4 w-4" />
            <span>BENCHMARK.md — 5-Tier Public AI Architecture Benchmark</span>
          </div>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => (
                <h2 className="border-b border-[#E2DDD2] pb-2 text-xl font-bold text-[#141413] dark:border-zinc-800 dark:text-zinc-50">
                  {children}
                </h2>
              ),
              h2: ({ children }) => (
                <h3 className="mt-7 border-b border-[#EAE5DA] pb-1.5 text-base font-bold text-[#141413] dark:border-zinc-900 dark:text-zinc-100">
                  {children}
                </h3>
              ),
              h3: ({ children }) => (
                <h4 className="mt-5 text-sm font-semibold text-[#C2410C] dark:text-amber-400">
                  {children}
                </h4>
              ),
              p: ({ children }) => (
                <p className="mt-3 text-sm leading-relaxed text-[#44403C] dark:text-zinc-300">
                  {children}
                </p>
              ),
              ul: ({ children }) => (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#44403C] dark:text-zinc-300">
                  {children}
                </ul>
              ),
              table: ({ children }) => (
                <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2DDD2] dark:border-zinc-800">
                  <table className="w-full border-collapse text-left text-xs">{children}</table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="bg-[#F2EFE8] font-mono text-xs uppercase text-[#57534E] dark:bg-zinc-900 dark:text-zinc-400">
                  {children}
                </thead>
              ),
              th: ({ children }) => (
                <th className="border-b border-[#E2DDD2] px-3 py-2 font-semibold dark:border-zinc-800">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="border-b border-[#EAE5DA] px-3 py-2 text-[#44403C] dark:border-zinc-900 dark:text-zinc-300">
                  {children}
                </td>
              ),
              code: ({ children, className }) =>
                className ? (
                  <code className="font-mono text-xs">{children}</code>
                ) : (
                  <code className="rounded bg-[#EAE5DA] px-1.5 py-0.5 font-mono text-xs text-[#C2410C] dark:bg-zinc-900 dark:text-amber-300">
                    {children}
                  </code>
                ),
              pre: ({ children }) => (
                <pre className="mt-4 overflow-x-auto rounded-xl bg-[#141413] p-4 font-mono text-xs text-zinc-100">
                  {children}
                </pre>
              ),
            }}
          >
            {benchmarkMd}
          </ReactMarkdown>
        </section>
      )}

      <EngineeringDisclaimer />
    </div>
  );
}

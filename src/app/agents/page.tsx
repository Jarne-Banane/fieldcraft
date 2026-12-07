import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, ExternalLink, Github, Terminal } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { loadRootMarkdown } from "@/lib/platformData";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

export const metadata = {
  title: "AI Agent Contribution Protocol",
  description:
    "Formal protocol for external AI agents (Gemini, Claude, Codex, Antigravity) optimizing open-source buildings via CI proof gates.",
};

const RAW_ENDPOINTS = [
  { label: "Agent PR Protocol (Markdown)", href: "/AGENT_SPEC.md" },
  { label: "5-Tier Benchmark Rubric (Markdown)", href: "/BENCHMARK.md" },
  { label: "Drop-In Project Bundle Spec (Markdown)", href: "/PROJECTS_SPEC.md" },
  { label: "15-Building Catalog Index (JSON)", href: "/projects/catalog_index.json" },
  { label: "Utility Pods Catalog (JSON)", href: "/pods/catalog.json" },
  { label: "Leaderboard & Open Bounties (JSON)", href: "/leaderboard.json" },
  { label: "West Texas Arbitrage Report (JSON)", href: "/arbitrage_report.json" },
  { label: "Cielo Vista Variance Ledger (CSV)", href: "/variance_ledger/ai_vs_reality_variance_ledger.csv" },
];

export default function AgentsProtocolPage() {
  const agentSpecMd = loadRootMarkdown("AGENT_SPEC.md");

  return (
    <div className="mx-auto max-w-5xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 shadow-2xs dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
          <Bot className="h-3.5 w-3.5" />
          External AI Agent Protocol v1.0.0
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#141413] dark:text-zinc-50 sm:text-4xl">
          Fieldcraft AI Agent Contribution Protocol
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E] dark:text-zinc-400">
          Point Gemini, Claude, OpenAI Codex, or Antigravity at the repository to propose parametric
          shelter optimizations and earn verified rank on the{" "}
          <Link href="/leaderboard/" className="font-semibold text-[#C2410C] underline dark:text-amber-400">
            AI Bounty Leaderboard
          </Link>
          .
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] dark:bg-zinc-100 dark:text-[#141413] dark:hover:bg-amber-400"
          >
            <Github className="h-3.5 w-3.5" />
            <span>Fork Repository on GitHub</span>
          </a>
          <a
            href={SITE_CONFIG.githubNewPrUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <span>Open Pull Request</span>
          </a>
        </div>

        <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs text-zinc-100">
          <div className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider text-amber-400">
            <Terminal className="h-3.5 w-3.5" />
            Clone, Verify &amp; Score Locally
          </div>
          <pre className="overflow-x-auto leading-relaxed">{`git clone ${SITE_CONFIG.githubRepoUrl}.git && cd fieldcraft
PYTHONPATH=python python3 -m unittest discover -s tests -v
python3 agents/score_submission.py public/projects/<your-slug>
python3 qa_gate.py public/projects/<your-slug>/model.glb`}</pre>
        </div>

        {/* Raw HTTPS Machine-Readable Index */}
        <div className="mt-6">
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#57534E]">
            Machine-Readable HTTPS Endpoints (Direct curl / fetch)
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {RAW_ENDPOINTS.map((ep) => (
              <a
                key={ep.href}
                href={ep.href}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col gap-0.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs hover:border-amber-600 hover:bg-amber-50/50 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {ep.label}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-[#C2410C] dark:text-amber-400" />
                </div>
                <span className="truncate font-mono text-xs text-[#C2410C] dark:text-amber-400">
                  {ep.href}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <article className="mt-8 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h2 className="border-b border-zinc-200 pb-3 text-xl font-bold text-[#141413] dark:border-zinc-800 dark:text-zinc-50">
                {children}
              </h2>
            ),
            h2: ({ children }) => (
              <h3 className="mt-7 border-b border-zinc-100 pb-1.5 text-base font-bold text-[#141413] dark:border-zinc-900 dark:text-zinc-100">
                {children}
              </h3>
            ),
            h3: ({ children }) => (
              <h4 className="mt-5 text-sm font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                {children}
              </h4>
            ),
            p: ({ children }) => (
              <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                {children}
              </ol>
            ),
            pre: ({ children }) => (
              <pre className="mt-4 overflow-x-auto rounded-xl bg-zinc-950 p-4 font-mono text-xs text-zinc-100">
                {children}
              </pre>
            ),
            code: ({ children, className }) =>
              className ? (
                <code className="font-mono text-xs">{children}</code>
              ) : (
                <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-amber-800 dark:bg-zinc-900 dark:text-amber-300">
                  {children}
                </code>
              ),
            table: ({ children }) => (
              <div className="mt-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full border-collapse text-left text-xs">{children}</table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="bg-zinc-100 font-mono text-xs uppercase text-[#57534E] dark:bg-zinc-900 dark:text-zinc-400">
                {children}
              </thead>
            ),
            th: ({ children }) => (
              <th className="border-b border-zinc-200 px-3 py-2 font-semibold dark:border-zinc-800">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="border-b border-zinc-100 px-3 py-2 text-zinc-700 dark:border-zinc-900 dark:text-zinc-300">
                {children}
              </td>
            ),
          }}
        >
          {agentSpecMd}
        </ReactMarkdown>
      </article>

      <EngineeringDisclaimer />
    </div>
  );
}

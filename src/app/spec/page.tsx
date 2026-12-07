import fs from "fs";
import path from "path";
import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, FileCode2, Github } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export const metadata = {
  title: "Drop-In Project Specification",
  description:
    "Standardized folder structure, project.json schema, model.glb naming rules, and bom.csv format.",
};

export default function SpecPage() {
  const specPath = path.join(process.cwd(), "PROJECTS_SPEC.md");
  const specMd = fs.existsSync(specPath)
    ? fs.readFileSync(specPath, "utf8")
    : "# PROJECTS_SPEC.md not found";

  return (
    <div className="mx-auto max-w-4xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Shelter Archive</span>
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#C2410C] dark:text-amber-400">
          <FileCode2 className="h-4 w-4" />
          <span>PROJECTS_SPEC.md (Unified v{SITE_CONFIG.specVersion} Snake-Case Schema)</span>
        </div>
        <a
          href={`${SITE_CONFIG.githubRepoUrl}/blob/main/PROJECTS_SPEC.md`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <Github className="h-3.5 w-3.5" />
          View on GitHub
        </a>
      </div>

      <article className="mt-4 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 dark:border-zinc-800 dark:bg-[#161614] sm:p-10">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="border-b border-zinc-200 pb-3 text-2xl font-bold tracking-tight text-[#141413] dark:border-zinc-800 dark:text-zinc-50 sm:text-3xl">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="mt-8 border-b border-zinc-100 pb-2 text-lg font-semibold text-[#141413] dark:border-zinc-900 dark:text-zinc-100">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="mt-5 text-sm font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                {children}
              </h3>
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
              <pre className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 dark:border-zinc-800">
                {children}
              </pre>
            ),
            code: ({ children, className }) => {
              const isBlock = Boolean(className);
              if (isBlock) {
                return <code className="font-mono text-xs">{children}</code>;
              }
              return (
                <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-amber-800 dark:bg-zinc-900 dark:text-amber-300">
                  {children}
                </code>
              );
            },
            table: ({ children }) => (
              <div className="mt-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full border-collapse text-left text-xs">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="bg-zinc-100 font-mono text-xs uppercase tracking-wider text-[#57534E] dark:bg-zinc-900 dark:text-zinc-400">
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
          {specMd}
        </ReactMarkdown>
      </article>
    </div>
  );
}

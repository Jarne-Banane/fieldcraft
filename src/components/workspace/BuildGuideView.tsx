"use client";

import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CheckCircle2, ClipboardCheck, RotateCcw, Wrench } from "lucide-react";

interface BuildGuideViewProps {
  slug: string;
  markdown: string;
}

/**
 * Renders build_guide.md with interactive persistent step checklists,
 * styled fastener tables, and architectural callouts.
 */
export function BuildGuideView({ slug, markdown }: BuildGuideViewProps) {
  const storageKey = `fieldcraft-checklist-${slug}`;
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  // Count total markdown checklist items (`- [ ]` or `- [x]`)
  const checklistTexts = useMemo(() => {
    const matches = markdown.match(/^\s*[-*]\s+\[[ xX]\]\s+.+$/gm) || [];
    return matches.map((line, idx) => `${idx}:${line.replace(/^\s*[-*]\s+\[[ xX]\]\s+/, "").trim()}`);
  }, [markdown]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setCheckedMap(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const toggleItem = (key: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const resetChecklist = () => {
    setCheckedMap({});
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const totalSteps = checklistTexts.length;
  const completedSteps = checklistTexts.filter((k) => checkedMap[k]).length;
  const pct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  // Deterministic counter during markdown render for task list items
  let taskCounter = 0;

  if (!markdown.trim()) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
        No <code>build_guide.md</code> found for this project yet.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Interactive Progress Header */}
      {totalSteps > 0 && (
        <div className="no-print flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Shop & Field Assembly Checklist
              </div>
              <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {completedSteps} of {totalSteps} verification steps checked ({pct}%)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-2 w-36 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            {completedSteps > 0 && (
              <button
                type="button"
                onClick={resetChecklist}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* Rendered Markdown Document */}
      <article className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="border-b border-zinc-200 pb-3 text-2xl font-bold tracking-tight text-zinc-950 dark:border-zinc-800 dark:text-zinc-50">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="mt-8 flex items-center gap-2 border-b border-zinc-100 pb-2 text-lg font-semibold tracking-tight text-zinc-950 dark:border-zinc-900 dark:text-zinc-100">
                <Wrench className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>{children}</span>
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="mt-6 text-sm font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {children}
              </p>
            ),
            blockquote: ({ children }) => (
              <blockquote className="mt-4 rounded-xl border-l-4 border-amber-600 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-zinc-800 dark:border-amber-500 dark:bg-amber-950/30 dark:text-zinc-200">
                {children}
              </blockquote>
            ),
            hr: () => (
              <hr className="my-6 border-zinc-200 dark:border-zinc-800" />
            ),
            ul: ({ children, className }) => {
              const isTaskList = className?.includes("contains-task-list");
              return (
                <ul
                  className={
                    isTaskList
                      ? "mt-3 space-y-2"
                      : "mt-3 list-disc space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300"
                  }
                >
                  {children}
                </ul>
              );
            },
            li: ({ children, className }) => {
              const isTaskItem = className?.includes("task-list-item");
              if (!isTaskItem) {
                return <li className="leading-relaxed">{children}</li>;
              }
              const idx = taskCounter++;
              const itemKey = checklistTexts[idx] || `task-${idx}`;
              const isChecked = !!checkedMap[itemKey];

              // Strip default disabled checkbox from remark-gfm children
              const contentChildren = React.Children.toArray(children).filter(
                (child) =>
                  !(
                    React.isValidElement<{ type?: string }>(child) &&
                    child.type === "input" &&
                    child.props?.type === "checkbox"
                  )
              );

              return (
                <li className="list-none">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                      isChecked
                        ? "border-emerald-200 bg-emerald-50/70 text-zinc-500 line-through dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-zinc-500"
                        : "border-zinc-200/80 bg-zinc-50/60 text-zinc-800 hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-zinc-900/40 dark:text-zinc-200 dark:hover:border-zinc-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleItem(itemKey)}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-300 accent-emerald-600 dark:border-zinc-700"
                    />
                    <span className="leading-relaxed">{contentChildren}</span>
                    {isChecked && (
                      <CheckCircle2 className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </label>
                </li>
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
              <thead className="bg-zinc-100 font-mono text-[10px] uppercase tracking-wider text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                {children}
              </thead>
            ),
            th: ({ children }) => (
              <th className="border-b border-zinc-200 px-3 py-2.5 font-semibold dark:border-zinc-800">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="border-b border-zinc-100 px-3 py-2.5 text-zinc-700 dark:border-zinc-900 dark:text-zinc-300">
                {children}
              </td>
            ),
            code: ({ children }) => (
              <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-amber-800 dark:bg-zinc-900 dark:text-amber-300">
                {children}
              </code>
            ),
            strong: ({ children }) => (
              <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
                {children}
              </strong>
            ),
          }}
        >
          {markdown}
        </ReactMarkdown>
      </article>
    </div>
  );
}

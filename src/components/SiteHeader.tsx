"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github, Moon, Sun } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { useTheme } from "./ThemeProvider";

const NAV_ITEMS = [
  { href: "/", label: "Catalog" },
  { href: "/pods/", label: "Pods" },
  { href: "/leaderboard/", label: "Leaderboard" },
  { href: "/tools/", label: "Tools" },
  { href: "/agents/", label: "Agents" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E2DDD2] bg-[#F5F2EB]/92 backdrop-blur-md dark:border-zinc-800/90 dark:bg-[#111110]/92">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex shrink-0 items-center gap-2.5 text-[#141413] dark:text-[#F5F2EB]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-[#141413] font-mono text-[11px] font-bold tracking-tight text-[#FAF8F4] transition-colors group-hover:bg-[#C2410C] dark:bg-[#F5F2EB] dark:text-[#141413] dark:group-hover:bg-[#EA580C] dark:group-hover:text-white">
            {SITE_CONFIG.shortMark}
          </span>
          <span className="text-sm font-semibold tracking-tight">
            {SITE_CONFIG.name}
          </span>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto sm:gap-1.5">
          {NAV_ITEMS.map(({ href, label }) => {
            const active =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/projects")
                : pathname.startsWith(href.replace(/\/$/, ""));
            return (
              <Link
                key={href}
                href={href}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                    : "text-[#57534E] hover:bg-[#EAE5DA] hover:text-[#141413] dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-[#F5F2EB]"
                }`}
              >
                {label}
              </Link>
            );
          })}

          <span className="mx-1 hidden h-4 w-px bg-[#D9D3C7] dark:bg-zinc-800 sm:block" />

          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Fieldcraft on GitHub"
            title="Fork Fieldcraft on GitHub"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D9D3C7] bg-[#FAF8F4] text-[#141413] transition-colors hover:border-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-200 dark:hover:bg-zinc-100 dark:hover:text-zinc-950"
          >
            <Github className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to drafting-paper light mode" : "Switch to studio dark mode"}
            title={isDark ? "Switch to drafting-paper light mode" : "Switch to studio dark mode"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D9D3C7] bg-[#FAF8F4] text-[#57534E] transition-colors hover:border-[#141413] hover:text-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </nav>
      </div>
    </header>
  );
}

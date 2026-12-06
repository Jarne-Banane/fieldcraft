"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Box,
  Calculator,
  Compass,
  FileCode2,
  Github,
  Layers,
  Moon,
  Sun,
  Trophy,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { useTheme } from "./ThemeProvider";

const NAV_ITEMS = [
  { href: "/", label: "Catalog", icon: Compass },
  { href: "/pods/", label: "Pods", icon: Box },
  { href: "/details/", label: "Details", icon: Layers },
  { href: "/tools/", label: "Tools", icon: Calculator },
  { href: "/leaderboard/", label: "Leaderboard", icon: Trophy },
  { href: "/agents/", label: "Agents", icon: Bot },
  { href: "/spec/", label: "Spec", icon: FileCode2 },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-zinc-200/90 bg-[#faf9f6]/92 backdrop-blur-md dark:border-zinc-800/90 dark:bg-[#090b0f]/92">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex shrink-0 items-center gap-2 text-zinc-950 dark:text-zinc-50"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-950 font-mono text-xs font-bold tracking-tight text-white transition-colors group-hover:bg-amber-600 dark:bg-zinc-100 dark:text-zinc-950 dark:group-hover:bg-amber-400">
            {SITE_CONFIG.shortMark}
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-semibold leading-none tracking-tight">
              {SITE_CONFIG.name}
            </span>
            <span className="hidden font-mono text-[9px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400 md:block">
              Open Building Atlas
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-0.5 overflow-x-auto sm:gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/projects")
                : pathname.startsWith(href.replace(/\/$/, ""));
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:px-2.5 ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </Link>
            );
          })}

          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noreferrer"
            title="Fork Fieldcraft / Open Building Atlas on GitHub"
            className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 transition hover:border-zinc-900 hover:bg-zinc-900 hover:text-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-100 dark:hover:bg-zinc-100 dark:hover:text-zinc-950"
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">GitHub</span>
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="ml-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </nav>
      </div>
    </header>
  );
}

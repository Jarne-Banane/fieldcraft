"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github, Menu, Moon, Sun, X } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { useTheme } from "./ThemeProvider";

const NAV_ITEMS = [
  { href: "/", label: "Discover" },
  { href: "/shelters/", label: "Shelters" },
  { href: "/budget/", label: "Budget" },
  { href: "/pods/", label: "Utilities" },
  { href: "/leaderboard/", label: "Build scores" },
  { href: "/tools/", label: "Tools" },
  { href: "/workshop/", label: "Workshop" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const normalizedPath = (pathname || "/").replace(/\/+$/, "") || "/";

  const isActiveHref = (href: string) => {
    const normHref = href.replace(/\/+$/, "") || "/";
    if (normHref === "/") {
      return normalizedPath === "/" || normalizedPath.startsWith("/work/");
    }
    return (normHref === "/shelters" && normalizedPath.startsWith("/projects")) || normalizedPath === normHref || normalizedPath.startsWith(`${normHref}/`);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E2DDD2] bg-[#F5F2EB]/95 backdrop-blur-md dark:border-zinc-800/90 dark:bg-[#111110]/95">
      <div className="ex-bound flex h-[68px] items-center justify-between gap-3">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="group inline-flex shrink-0 items-center gap-2.5 text-[#141413] dark:text-[#F5F2EB]"
        >
          <svg aria-hidden="true" viewBox="0 0 40 36" width="39" height="36" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
            <path d="M2 30 16 6l14 24H2Zm11 0 11-19 14 19H13ZM9 19h12"/>
            <circle cx="32" cy="6" r="4" fill="#b04420" stroke="none"/>
          </svg>
          <span className="text-[28px] font-serif font-bold tracking-[-.06em]">
            {SITE_CONFIG.name}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActiveHref(href);
            return (
              <Link
                key={href}
                aria-current={active ? "page" : undefined}
                href={href}
                className={`shrink-0 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                    : "text-[#57534E] hover:bg-[#EAE5DA] hover:text-[#141413] dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-[#F5F2EB]"
                }`}
              >
                {label}
              </Link>
            );
          })}

          <span className="mx-1.5 h-4 w-px bg-[#D9D3C7] dark:bg-zinc-800" />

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

        {/* Mobile Controls + Hamburger */}
        <div className="flex items-center gap-2 lg:hidden">
          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Fieldcraft on GitHub"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#D9D3C7] bg-[#FAF8F4] text-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <Github className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to drafting-paper light mode" : "Switch to studio dark mode"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#D9D3C7] bg-[#FAF8F4] text-[#57534E] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#141413] bg-[#141413] text-[#FAF8F4] dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2DDD2] bg-[#FAF8F4] px-4 py-3 dark:border-zinc-800 dark:bg-[#161614] lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActiveHref(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center justify-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                      : "border border-[#E2DDD2] bg-white text-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-[#E2DDD2] pt-2.5 text-xs text-[#57534E] dark:border-zinc-800 dark:text-zinc-400">
            <Link href="/details/" onClick={() => setMobileOpen(false)} className="py-1 font-mono underline">
              Connection Details
            </Link>
            <Link href="/spec/" onClick={() => setMobileOpen(false)} className="py-1 font-mono underline">
              JSON Spec
            </Link>
            <a
              href={SITE_CONFIG.builderXUrl}
              target="_blank"
              rel="noreferrer"
              className="py-1 font-mono font-semibold text-[#C2410C] dark:text-amber-400"
            >
              {SITE_CONFIG.builderHandle}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

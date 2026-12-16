"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github, Menu, Moon, Sun, X, Calculator } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { useTheme } from "./ThemeProvider";

const sections = [
  ["/", "Catalog"],
  ["/pods/", "Utility pods"],
  ["/tools/", "Tools"],
  ["/leaderboard/", "Leaderboard"],
  ["/agents/", "Agents"],
];

export function SiteHeader() {
  const path = usePathname();
  const { isDark, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  return (
    <header
      className="masthead no-print"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="page-width">
        <Link href="/" className="wordmark" onClick={() => setOpen(false)}>
          <svg
            width="43"
            height="36"
            viewBox="0 0 46 36"
            fill="none"
            aria-hidden
          >
            <circle cx="31" cy="8" r="5.5" fill="#da602e" />
            <path
              d="M2 30 17 6l14 24H2Zm10 0 10-16m-1 16L32 15l12 15H30"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
          Fieldcraft
        </Link>
        <nav id="main-links" aria-label="Main" data-open={open}>
          {sections.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={
                (
                  href === "/"
                    ? path === "/" || path.startsWith("/projects/")
                    : path.startsWith(href)
                )
                  ? "page"
                  : undefined
              }
            >
              {label}
            </Link>
          ))}
          <Link className="lg:hidden" href="/details/">
            Connection details
          </Link>
          <Link className="lg:hidden" href="/spec/">
            Project spec
          </Link>
          <a className="lg:hidden" href={SITE_CONFIG.githubRepoUrl}>
            GitHub
          </a>
        </nav>
        <div className="nav-actions">
          <a
            href={SITE_CONFIG.githubRepoUrl}
            className="hidden lg:grid"
            aria-label="GitHub"
            target="_blank"
            rel="noreferrer"
          >
            <Github size={20} />
          </a>
          <button
            aria-label={isDark ? "Light mode" : "Dark mode"}
            onClick={toggleTheme}
          >
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <Link
            href="/budget/"
            className="budget-link"
            onClick={() => setOpen(false)}
          >
            <Calculator size={17} /> Budget
            <span className="hidden sm:inline"> planner</span>
          </Link>
          <button
            className="lg:hidden"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="main-links"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

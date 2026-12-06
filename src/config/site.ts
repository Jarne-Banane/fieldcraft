/**
 * Central site branding and repository configuration.
 * Rename the application or point to your fork/org GitHub repo by editing below.
 */
export const SITE_CONFIG = {
  name: "Fieldcraft",
  shortMark: "FC",
  tagline: "AI-designed, field-prototyped off-grid shelters.",
  subtitle:
    "Open-source, mathematically verified off-grid architecture — from 2021 IRC / NDS 2024 / ASCE 7-22 proofs and 3D glTF models to McCoy's Alpine TX cut lists and real desert build logs.",
  url: "https://fieldcraft-shelters.netlify.app",
  githubRepoUrl: "https://github.com/Jarne-Banane/fieldcraft",
  githubNewPrUrl: "https://github.com/Jarne-Banane/fieldcraft/pulls",
  githubIssuesUrl: "https://github.com/Jarne-Banane/fieldcraft/issues",
  specVersion: "4.1",
  projectsDir: "public/projects",
  footerNote:
    "Open-source architectural engineering aid (MIT code / CERN-OHL-S v2 hardware plans). Not a PE stamp; verify site loads and local AHJ rules before construction.",
} as const;

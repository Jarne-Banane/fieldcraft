/**
 * Central site branding, builder identity, and repository configuration.
 */
export const SITE_CONFIG = {
  name: "Fieldcraft",
  shortMark: "FC",
  tagline: "Pick a budget. Get a buildable off-grid shelter.",
  subtitle:
    "Open-source off-grid shelters with 3D models, IRC/ASCE structural calcs, and West Texas yard & surplus shopping lists — tested on our own Terlingua build.",
  url: "https://fieldcraft-shelters.netlify.app",
  ogImage: "/projects/desert-micro-shelter/photos/desert-envelope-complete.jpg",
  builderName: "Jarne",
  builderHandle: "@jarneoffgrid",
  builderXUrl: "https://x.com/jarneoffgrid",
  githubRepoUrl: "https://github.com/Jarne-Banane/fieldcraft",
  githubNewPrUrl: "https://github.com/Jarne-Banane/fieldcraft/pulls",
  githubIssuesUrl: "https://github.com/Jarne-Banane/fieldcraft/issues",
  specVersion: "4.1",
  projectsDir: "public/projects",
  footerNote:
    "Open-source architectural engineering aid (MIT code / CERN-OHL-S v2 hardware plans). Not a PE stamp; verify site loads and local AHJ rules before construction.",
} as const;

/**
 * Central site branding, builder identity, and repository configuration.
 */
export const SITE_CONFIG = {
  name: "Fieldcraft",
  shortMark: "FC",
  tagline: "Homes and shelters for the high desert.",
  subtitle:
    "Tour West Texas homes in 3D, compare cost studies and explore the drawings behind the designs.",
  url: "https://fieldcraft-shelters.netlify.app",
  ogImage: "/studies/ocotillo-court-v2/gate.webp",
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

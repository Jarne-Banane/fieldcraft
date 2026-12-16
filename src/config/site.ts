/**
 * Central site branding, builder identity, and repository configuration.
 */
export const SITE_CONFIG = {
  name: "Fieldcraft",
  shortMark: "FC",
  tagline: "Off-grid shelter designs and plans",
  subtitle:
    "Open-source off-grid shelters with 3D models, IRC/ASCE structural calcs, and West Texas yard shopping lists — tested on our own Terlingua build.",
  url: "https://fieldcraft-shelters.netlify.app",
  ogImage: "/concepts/cielo-vista-panorama.webp",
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

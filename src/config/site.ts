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
  ogImage: "/land/ocotillo-sky.webp",
  builderName: "Jarne",
  builderHandle: "@jarneoffgrid",
  builderXUrl: "https://x.com/jarneoffgrid",
  githubRepoUrl: "https://github.com/Jarne-Banane/fieldcraft",
  githubNewPrUrl: "https://github.com/Jarne-Banane/fieldcraft/pulls",
  githubIssuesUrl: "https://github.com/Jarne-Banane/fieldcraft/issues",
  specVersion: "4.1",
  projectsDir: "public/projects",
  footerNote:
    "Design studies and preliminary estimates. Have a local professional review site conditions, engineering and permits before building.",
} as const;

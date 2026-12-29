import { homes } from "@/components/studies/homes";
import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";
import { listProjectSlugs } from "@/lib/projects";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.url;
  const staticRoutes = [
    "",
    "/budget/",
    "/cinema/",
    "/teepees/",
    "/site-plan/",
    "/pods/",
    "/leaderboard/",
    "/tools/",
    "/tools/span-calculator/",
    "/tools/cut-list-optimizer/",
    "/tools/rainwater-calculator/",
    "/agents/",
    "/details/",
    "/spec/",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${base}${route}`,
    changeFrequency: "weekly",
    priority: route === "" || route === "/budget/" ? 1.0 : 0.8,
  }));

  for (const slug of [...listProjectSlugs(), ...homes.map(h => h.slug)]) {
    entries.push({
      url: `${base}/projects/${slug}/`,
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }

  return entries;
}

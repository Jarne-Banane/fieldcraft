import {vistaSlug,vistaPoster} from "@/components/studio/films";
import {Study} from "@/components/studio/Study";
import {rows,render} from "@/components/studio/designs";
import { homes, media, url } from "@/components/studies/homes";
import { HomeStudy } from "@/components/studies/Collection";
import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProjectSlugs, loadProject } from "@/lib/projects";
import {
  loadCieloVistaVarianceCsv,
  loadConnectionDetails,
  loadRegionsData,
  loadUtilityPods,
} from "@/lib/platformData";
import { ProjectWorkspace } from "@/components/workspace/ProjectWorkspace";

export function generateStaticParams() {
  return [...listProjectSlugs(), ...homes.map(h => h.slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const home = homes.find(h => h.slug === slug);
  if (home) {
    const image = media(home) + home.images[0][0] + ".webp";
    return {
      title: home.title, description: home.story,
      openGraph: { title: home.title + " | Fieldcraft", description: home.story, url: url(home), images: [image] },
      twitter: { card: "summary_large_image", title: home.title, description: home.story, images: [image] }
    };
  }
  const project = loadProject(slug);
  if (!project) return { title: "Project Not Found" };

  const vista=slug===vistaSlug;
  const imageUrl=vista?vistaPoster:render(slug);
  const design=rows.find(v=>v.slug===slug)!;

  return {
    title: design.name,
    description: design.story,
    openGraph: {
      title: `${design.name} — Fieldcraft`,
      description: design.story,
      images: [{ url: imageUrl, width: vista?1536:1024, height: vista?1024:737, alt: design.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${design.name} — Fieldcraft`,
      description: design.story,
      images: [imageUrl],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const home = homes.find(h => h.slug === slug);
  if (home) return <HomeStudy home={home} />;
  const project = loadProject(slug);

  if (!project) {
    notFound();
  }

  const regionsData = loadRegionsData();
  const details = loadConnectionDetails();
  const allPods = loadUtilityPods();
  const cieloVistaCsvRows = loadCieloVistaVarianceCsv();

  return (
    <Study project={project}><ProjectWorkspace
      project={project}
      regionsData={regionsData}
      details={details}
      compatiblePods={allPods}
      cieloVistaCsvRows={cieloVistaCsvRows}
    /></Study>
  );
}

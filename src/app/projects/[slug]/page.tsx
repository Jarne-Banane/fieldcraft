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
  return listProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = loadProject(slug);
  if (!project) return { title: "Project Not Found" };

  const imageUrl = (project.meta.thumbnail || "/projects/desert-micro-shelter/photos/desert-envelope-complete.jpg").split("?")[0];

  return {
    title: `${project.meta.title} (${project.meta.version})`,
    description: project.meta.tagline,
    openGraph: {
      title: `${project.meta.title} — Fieldcraft`,
      description: project.meta.tagline,
      images: [{ url: imageUrl, width: 800, height: 500, alt: project.meta.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.meta.title} — Fieldcraft`,
      description: project.meta.tagline,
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
  const project = loadProject(slug);

  if (!project) {
    notFound();
  }

  const regionsData = loadRegionsData();
  const details = loadConnectionDetails();
  const allPods = loadUtilityPods().filter(p => p.compatible_shelters.includes(slug) && p.snap_anchors[slug]?.length);
  const cieloVistaCsvRows = loadCieloVistaVarianceCsv();

  return (
    <ProjectWorkspace
      project={project}
      regionsData={regionsData}
      details={details}
      compatiblePods={allPods}
      cieloVistaCsvRows={cieloVistaCsvRows}
    />
  );
}

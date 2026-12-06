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

  return {
    title: `${project.meta.title} (${project.meta.version})`,
    description: project.meta.tagline,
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
  const allPods = loadUtilityPods();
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

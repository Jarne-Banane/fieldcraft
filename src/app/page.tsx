import React from "react";
import { loadProjectCardSummaries } from "@/lib/projects";
import { loadCieloVistaVarianceCsv, loadUtilityPods } from "@/lib/platformData";
import { ProjectGallery } from "@/components/gallery/ProjectGallery";

export default function HomePage() {
  const projects = loadProjectCardSummaries();
  const pods = loadUtilityPods().map((pod) => ({
    pod_id: pod.pod_id,
    name: pod.name,
    category: pod.category,
    previewUrl: `/pods/${pod.pod_id}/preview.png?v=cad4`,
    totalUsd: pod.bom_summary.total_usd,
    soloHours: pod.solo_builder_hours.total_hours || 0,
    portCount: pod.utility_ports.length,
    footprintLabel: `${pod.footprint_ft.width_x}'×${pod.footprint_ft.length_z}'`,
  }));
  const variancePreview = loadCieloVistaVarianceCsv().filter(
    (r) => r.ai_predicted_spec
  );

  return (
    <ProjectGallery
      projects={projects}
      pods={pods}
      variancePreview={variancePreview}
    />
  );
}

import React from "react";
import { loadCieloVistaVarianceCsv, loadUtilityPods } from "@/lib/platformData";
import { PodsExplorer } from "@/components/pods/PodsExplorer";

export const metadata = {
  title: "Modular Off-Grid Utility Pods",
  description:
    "Drop-in solar, IPC horizontal wet-vent plumbing, and 2,500-gallon rainwater cistern pods with standardized snap-port coordinates.",
};

export default function PodsPage() {
  const pods = loadUtilityPods();
  const varianceRows = loadCieloVistaVarianceCsv();
  return <PodsExplorer pods={pods} varianceRows={varianceRows} />;
}

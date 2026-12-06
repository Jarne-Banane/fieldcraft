import React from "react";
import type { Metadata } from "next";
import { loadProjectCardSummaries } from "@/lib/projects";
import {
  loadRegionsData,
  loadUtilityPods,
  loadWestTexasYards,
} from "@/lib/platformData";
import { BudgetPlanner } from "@/components/budget/BudgetPlanner";

export const metadata: Metadata = {
  title: "Budget-to-Shelter Planner",
  description:
    "Enter your off-grid budget, site ZIP code, and surplus/auction material mix to match code-checked shelter plans and local West Texas supply-chain yards.",
};

export default function BudgetPage() {
  const projects = loadProjectCardSummaries();
  const pods = loadUtilityPods();
  const regionsData = loadRegionsData();
  const yards = loadWestTexasYards();

  return (
    <BudgetPlanner
      projects={projects}
      pods={pods}
      regionsData={regionsData}
      yards={yards}
    />
  );
}

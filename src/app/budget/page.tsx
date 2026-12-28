import React from "react";
import type { Metadata } from "next";
import { loadProjectCardSummaries } from "@/lib/projects";
import { loadWestTexasYards } from "@/lib/platformData";
import { BudgetPlanner } from "@/components/budget/BudgetPlanner";

export const metadata: Metadata = {
  title: "Budget-to-Shelter Planner",
  description:
    "Enter your all-new material budget to see Fieldcraft shell estimates for off-grid designs.",
};

export default function BudgetPage() {
  const projects = loadProjectCardSummaries();
  const yards = loadWestTexasYards();

  return <BudgetPlanner projects={projects} yards={yards} />;
}

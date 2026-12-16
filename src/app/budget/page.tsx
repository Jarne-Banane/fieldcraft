import React from "react";
import type { Metadata } from "next";
import { loadProjectCardSummaries } from "@/lib/projects";
import { loadWestTexasYards } from "@/lib/platformData";
import { BudgetPlanner } from "@/components/budget/BudgetPlanner";

export const metadata: Metadata = {
  title: "Budget-to-Shelter Planner",
  description:
    "Compare shell and shopping-list estimates with your own contingency and fixed costs.",
};

export default function BudgetPage() {
  const projects = loadProjectCardSummaries();
  const yards = loadWestTexasYards();

  return <BudgetPlanner projects={projects} yards={yards} />;
}

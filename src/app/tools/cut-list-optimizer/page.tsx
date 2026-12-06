import React from "react";
import type { Metadata } from "next";
import { CutListOptimizerClient } from "@/components/tools/CutListOptimizerClient";

export const metadata: Metadata = {
  title: "1D Lumber Cut-List & McCoy's 20-ft Optimizer",
  description:
    "Kerf-compensated 1D board nesting calculator comparing 8-ft, 12-ft, 16-ft, and McCoy's Alpine TX 20-ft SYP #2 bulk special-order lumber.",
};

export default function CutListOptimizerPage() {
  return <CutListOptimizerClient />;
}

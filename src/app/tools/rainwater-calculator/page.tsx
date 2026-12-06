import React from "react";
import type { Metadata } from "next";
import { RainwaterCalculatorClient } from "@/components/tools/RainwaterCalculatorClient";

export const metadata: Metadata = {
  title: "Metal Roof Rainwater Catchment Calculator",
  description:
    "Texas Water Development Board off-grid rainwater harvest and 2,500-gallon cistern sizing calculator for West Texas metal roofs.",
};

export default function RainwaterCalculatorPage() {
  return <RainwaterCalculatorClient />;
}

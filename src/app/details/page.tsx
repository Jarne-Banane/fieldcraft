import React from "react";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { loadConnectionDetails } from "@/lib/platformData";
import {
  ConnectionDetailsPanel,
  LaserKitCard,
} from "@/components/platform/ConnectionDetailsPanel";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

export const metadata = {
  title: "SVG Connection Details & Miniature Laser Kit",
  description:
    "Dimensioned SVG structural uplift, desert window flashing, IPC wet-vent DWV details, and the 10.5-inch miniature tipi laser kit.",
};

export default function DetailsPage() {
  const details = loadConnectionDetails();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to 15-Building Atlas
      </Link>

      <section className="mt-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
          <Layers className="h-3.5 w-3.5" />
          Reusable Engineering Detail Library ({details.length} Dimensioned SVGs)
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
          Weatherproofing, Uplift &amp; Structural Connection Details
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Standardized, code-referenced architectural SVG details shared across Fieldcraft
          shelters, plus our 10.5&quot; kerf-compensated physical desktop laser-cut tipi twin.
        </p>
      </section>

      <div className="mt-8 space-y-10">
        <ConnectionDetailsPanel details={details} />
        <LaserKitCard />
      </div>

      <EngineeringDisclaimer />
    </div>
  );
}

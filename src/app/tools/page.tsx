import React from "react";
import Link from "next/link";
import { ArrowRight, Calculator, CloudRain, Ruler, Scissors } from "lucide-react";
import { loadRegionsData } from "@/lib/platformData";
import { ZipCodeValidator } from "@/components/platform/ZipCodeValidator";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

export const metadata = {
  title: "Free Off-Grid Engineering Calculators",
  description:
    "2021 IRC joist span calculator, 1D McCoy's 20-ft SYP lumber cut-list optimizer, rainwater catchment calculator, and US ZIP-code load screener.",
};

const TOOLS = [
  {
    href: "/tools/span-calculator/",
    title: "2021 IRC Joist Span Calculator",
    tag: "IRC Table R502.3.1(2)",
    desc: "Instant Southern Yellow Pine #2 and Douglas Fir-Larch #2 floor joist span & DCR check (40 psf live, 10 psf dead, L/360).",
    icon: Ruler,
  },
  {
    href: "/tools/cut-list-optimizer/",
    title: "1D Lumber Cut-List & McCoy's 20-ft Optimizer",
    tag: "Supply-Chain Arbitrage",
    desc: "Compute exact board count, kerf-compensated cuts per stick, waste percentage, and savings using McCoy's Alpine TX 20-ft SYP #2 bulk pricing ($13.93).",
    icon: Scissors,
  },
  {
    href: "/tools/rainwater-calculator/",
    title: "Metal Roof Rainwater Catchment Calculator",
    tag: "TWDB Off-Grid Water",
    desc: "Estimate annual rainwater harvest and cistern sizing using the Texas Water Development Board 0.623 × 0.85 metal roof coefficient.",
    icon: CloudRain,
  },
];

export default function ToolsHubPage() {
  const regionsData = loadRegionsData();

  return (
    <div className="mx-auto max-w-5xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-6 shadow-2xs dark:border-zinc-800 dark:bg-[#161614] sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-sky-900 dark:bg-sky-950/70 dark:text-sky-300">
          <Calculator className="h-3.5 w-3.5" />
          Open Engineering Calculators
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#141413] dark:text-zinc-50 sm:text-4xl">
          Free Off-Grid Structural &amp; Material Calculators
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#57534E] dark:text-zinc-400">
          Deterministic 2021 IRC, McCoy&apos;s Alpine TX lumber nesting, and West Texas rainwater
          tools running directly in your browser — backed by the same equations as our CI proof engine.
        </p>
      </section>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {TOOLS.map(({ href, title, tag, desc, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 transition hover:-translate-y-0.5 hover:border-amber-600 hover:shadow-md dark:border-zinc-800 dark:bg-[#161614]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800 group-hover:bg-[#C2410C] group-hover:text-white dark:bg-zinc-900 dark:text-zinc-200">
                <Icon className="h-4 w-4" />
              </span>
              <span className="font-mono text-xs uppercase tracking-wider text-[#57534E]">
                {tag}
              </span>
            </div>
            <h2 className="mt-4 text-base font-bold text-[#141413] group-hover:text-[#C2410C] dark:text-zinc-50 dark:group-hover:text-amber-400">
              {title}
            </h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
              {desc}
            </p>
            <div className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C2410C] dark:text-amber-400">
              Open Calculator <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8">
        <ZipCodeValidator regionsData={regionsData} designWindMph={115} designSnowPsf={10} />
      </div>

      <EngineeringDisclaimer />
    </div>
  );
}

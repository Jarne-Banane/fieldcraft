"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CloudRain } from "lucide-react";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";

const CITY_PRESETS = [
  { label: "Terlingua / Big Bend, TX (12.13 in)", rainIn: 12.13 },
  { label: "Alpine, TX (17.2 in)", rainIn: 17.2 },
  { label: "Joshua Tree / Mojave, CA (4.8 in)", rainIn: 4.8 },
  { label: "Santa Fe, NM (14.2 in)", rainIn: 14.2 },
  { label: "Austin / Hill Country, TX (34.3 in)", rainIn: 34.3 },
];

export function RainwaterCalculatorClient() {
  const [roofSqft, setRoofSqft] = useState(576);
  const [rainIn, setRainIn] = useState(12.13);
  const [dailyGal, setDailyGal] = useState(15);

  const annualGal = Math.round(roofSqft * rainIn * 0.623 * 0.85);
  const daysSupply = dailyGal > 0 ? Math.round(annualGal / dailyGal) : 0;
  const annualTankVolumes = annualGal / 2500;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/tools/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Engineering Tools
      </Link>

      <div className="mt-4 space-y-6">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-sky-700 dark:text-sky-400">
            Annual water balance
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141413] dark:text-zinc-50 sm:text-3xl">
            Off-Grid Metal Roof Rainwater Catchment Calculator
          </h1>
          <p className="mt-2 text-sm text-[#57534E] dark:text-zinc-400">
            Uses roof area, annual rainfall and an assumed 85% collection rate. Annual yield alone cannot predict dry spells or size storage.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CITY_PRESETS.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => setRainIn(c.rainIn)}
              className="min-h-[38px] rounded-lg border border-[#D6CFC2] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium text-[#141413] hover:border-sky-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 text-sm dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-3">
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Roof Plan Footprint (sq ft)
            <input
              type="number"
              min="20"
              max="5000"
              value={roofSqft}
              onChange={(e) => setRoofSqft(Math.max(0,Number(e.target.value) || 0))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Annual Rainfall (in)
            <input
              type="number"
              step="0.1"
              min="0"
              max="120"
              value={rainIn}
              onChange={(e) => setRainIn(Math.max(0,Number(e.target.value) || 0))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
          <label className="block text-xs font-medium text-[#57534E] dark:text-zinc-400">
            Target Daily Draw (gal/day)
            <input
              type="number"
              min="1"
              max="500"
              value={dailyGal}
              onChange={(e) => setDailyGal(Math.max(0,Number(e.target.value) || 0))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#D6CFC2] bg-white p-2 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
        </div>

        <div className="grid gap-4 rounded-2xl border border-sky-300 bg-sky-50 p-5 font-mono text-sky-950 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-1 text-xs uppercase opacity-75">
              <CloudRain className="h-3.5 w-3.5" />
              Annual Harvest
            </div>
            <div className="mt-1 text-xl font-bold">{annualGal.toLocaleString("en-US")} gal</div>
          </div>
          <div>
            <div className="text-xs uppercase opacity-75">Equivalent days of demand</div>
            <div className="mt-1 text-xl font-bold">{dailyGal>0 ? daysSupply+" days" : "Enter daily use"}</div>
          </div>
          <div>
            <div className="text-xs uppercase opacity-75">Annual yield in 2,500-gallon tanks</div>
            <div className="mt-1 text-xl font-bold">{annualTankVolumes.toFixed(2)} tankfuls</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950">
          Need the full caliche pad, Enduraplas TLV02500 tank, pump/UV skid, and freeze-protection
          BOM?{" "}
          <Link href="/pods/" className="font-semibold text-[#C2410C] underline dark:text-amber-400">
            Inspect the 2,500-Gal Rainwater Cistern Utility Pod &rarr;
          </Link>
        </div>
      </div>

      <EngineeringDisclaimer />
    </div>
  );
}

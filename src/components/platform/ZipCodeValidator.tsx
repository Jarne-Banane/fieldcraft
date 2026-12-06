"use client";

import React, { useState } from "react";
import { MapPin } from "lucide-react";
import type { RegionsData } from "@/types/project";

export function ZipCodeValidator({
  regionsData,
  designSnowPsf = 10,
  designWindMph = 115,
}: {
  regionsData: RegionsData;
  designSnowPsf?: number;
  designWindMph?: number;
}) {
  const [zip, setZip] = useState("79852");
  if (!regionsData?.regions?.length) return null;

  const prefix = zip.trim().slice(0, 3);
  const match =
    regionsData.regions.find((r) => r.zip_prefixes.includes(prefix)) ||
    regionsData.regions[0];

  const windOk = designWindMph >= match.wind_v_ult_mph;
  const snowOk = Math.max(20, designSnowPsf) >= match.ground_snow_psf;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
          <MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          Check Compatibility for Your US ZIP Code
        </span>
        <input
          aria-label="Enter 5-digit US ZIP code"
          value={zip}
          onChange={(e) => setZip(e.target.value)}
          maxLength={5}
          placeholder="79852"
          className="w-28 rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-900 focus:border-amber-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      <div className="mt-3 space-y-1.5 rounded-lg border border-zinc-100 bg-zinc-50/90 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="font-semibold text-zinc-900 dark:text-zinc-100">
          {match.label} · IECC Climate Zone {match.iecc_zone}
        </div>
        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
          <span
            className={`rounded px-1.5 py-0.5 font-semibold ${
              windOk
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                : "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300"
            }`}
          >
            Wind: {match.wind_v_ult_mph} mph ({windOk ? "PASS" : "UPGRADE REQ"})
          </span>
          <span
            className={`rounded px-1.5 py-0.5 font-semibold ${
              snowOk
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
            }`}
          >
            Snow: {match.ground_snow_psf} psf ({snowOk ? "PASS" : "UPGRADE REQ"})
          </span>
          <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Frost Depth: {match.frost_in}&quot;
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
          {match.permit_note} Verify exact parcel wind/snow loads at{" "}
          <a
            href="https://ascehazardtool.org/"
            target="_blank"
            rel="noreferrer"
            className="font-mono text-amber-700 underline dark:text-amber-400"
          >
            ascehazardtool.org
          </a>
          .
        </p>
      </div>
    </div>
  );
}

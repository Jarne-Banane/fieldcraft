"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, MapPin } from "lucide-react";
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
  const [manualWind, setManualWind] = useState("");
  const [manualSnow, setManualSnow] = useState("");

  if (!regionsData?.regions?.length) return null;

  const cleaned = zip.trim();
  const isValidZip = /^\d{5}$/.test(cleaned);
  const prefix = cleaned.slice(0, 3);
  const match = isValidZip
    ? regionsData.regions.find((r) => r.zip_prefixes.includes(prefix)) || null
    : null;

  const parsedManualWind = manualWind.trim() !== "" ? Number(manualWind) : null;
  const parsedManualSnow = manualSnow.trim() !== "" ? Number(manualSnow) : null;
  const hasManualWind =
    parsedManualWind !== null && Number.isFinite(parsedManualWind) && parsedManualWind > 0;
  const hasManualSnow =
    parsedManualSnow !== null && Number.isFinite(parsedManualSnow) && parsedManualSnow >= 0;

  const windOk = match ? designWindMph >= match.wind_v_ult_mph : null;
  const snowOk = match ? designSnowPsf >= match.ground_snow_psf : null;

  const manualWindOk = hasManualWind ? designWindMph >= (parsedManualWind as number) : null;
  const manualSnowOk = hasManualSnow
    ? designSnowPsf >= (parsedManualSnow as number)
    : null;

  return (
    <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 text-xs dark:border-zinc-800 dark:bg-[#161614]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-zinc-300">
          <MapPin className="h-4 w-4 text-[#C2410C] dark:text-amber-400" />
          Check Your 5-Digit US ZIP Code
        </span>
        <input
          aria-label="Enter 5-digit US ZIP code"
          value={zip}
          onChange={(e) => setZip(e.target.value)}
          maxLength={5}
          inputMode="numeric"
          placeholder="e.g. 79852"
          className="h-10 w-28 rounded-lg border border-[#D6CFC2] bg-white px-3 py-1.5 font-mono text-xs font-medium text-[#141413] focus:border-[#141413] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      {!isValidZip ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#E2DDD2] bg-white p-3.5 text-xs text-[#57534E] dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#78716C]" />
          <div>
            <div className="font-semibold text-[#141413] dark:text-zinc-100">
              Invalid or incomplete ZIP code
            </div>
            <p className="mt-1 leading-relaxed">
              Enter a valid 5-digit US ZIP code (for example <code className="font-mono font-semibold">79852</code> for
              Terlingua / West Texas). We never pass unvalidated or malformed entries.
            </p>
          </div>
        </div>
      ) : match ? (
        <div className="mt-3 space-y-2 rounded-lg border border-[#E2DDD2] bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-semibold text-[#141413] dark:text-zinc-100">
              <CheckCircle2 className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
              <span>
                {match.label} · IECC Climate Zone {match.iecc_zone}
              </span>
            </div>
            <span className="font-mono text-xs text-[#57534E] dark:text-zinc-400">ZIP {cleaned}</span>
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <span
              className={`rounded px-2 py-1 font-semibold ${
                windOk
                  ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300"
                  : "bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300"
              }`}
            >
              Wind: {match.wind_v_ult_mph} mph ({windOk ? "Within input" : "Exceeds input"})
            </span>
            <span
              className={`rounded px-2 py-1 font-semibold ${
                snowOk
                  ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300"
              }`}
            >
              Snow: {match.ground_snow_psf} psf ({snowOk ? "Within input" : "Exceeds input"})
            </span>
            <span className="rounded bg-[#EAE5DA] px-2 py-1 text-[#44403C] dark:bg-zinc-800 dark:text-zinc-300">
              Frost Depth: {match.frost_in}&quot;
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#57534E] dark:text-zinc-400">
            {match.permit_note} Verify exact parcel wind/snow loads at{" "}
            <a
              href="https://ascehazardtool.org/"
              target="_blank"
              rel="noreferrer"
              className="font-mono font-semibold text-[#C2410C] underline dark:text-amber-400"
            >
              ascehazardtool.org
            </a>
            .
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-3 rounded-lg border border-amber-300 bg-amber-50/70 p-3.5 dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <div>
              <div className="font-semibold text-[#141413] dark:text-zinc-100">
                Region not covered yet (ZIP {cleaned})
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-zinc-300">
                ZIP prefix <code className="font-mono font-semibold">{prefix}xx</code> is not in our modeled regional screening table yet. Modeled presets currently cover West Texas (<code className="font-mono">797–799</code>), SW Low Desert, Rocky Mountain, PNW Marine, SE/Gulf Coast, and Northeast corridors. Look up your parcel at{" "}
                <a
                  href="https://ascehazardtool.org/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-semibold text-[#C2410C] underline dark:text-amber-400"
                >
                  ascehazardtool.org
                </a>{" "}
                and enter local loads below:
              </p>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#44403C] dark:text-zinc-300">
              Local Wind V_ult (mph)
              <input
                type="number"
                min="60"
                max="220"
                value={manualWind}
                onChange={(e) => setManualWind(e.target.value)}
                placeholder="e.g. 120"
                className="mt-1 h-9 w-full rounded-md border border-[#D6CFC2] bg-white px-2.5 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>
            <label className="block text-xs font-medium text-[#44403C] dark:text-zinc-300">
              Ground Snow Load (psf)
              <input
                type="number"
                min="0"
                max="200"
                value={manualSnow}
                onChange={(e) => setManualSnow(e.target.value)}
                placeholder="e.g. 25"
                className="mt-1 h-9 w-full rounded-md border border-[#D6CFC2] bg-white px-2.5 font-mono text-xs text-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {!hasManualWind && !hasManualSnow ? (
              <span className="rounded bg-white/90 px-2.5 py-1 font-semibold text-amber-900 ring-1 ring-amber-300 dark:bg-zinc-900 dark:text-amber-300 dark:ring-amber-800">
                Not Screened — Enter local wind/snow loads above
              </span>
            ) : (
              <>
                {hasManualWind && (
                  <span
                    className={`rounded px-2 py-1 font-semibold ${
                      manualWindOk
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300"
                        : "bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300"
                    }`}
                  >
                    Manual Wind {parsedManualWind} mph vs {designWindMph} mph design:{" "}
                    {manualWindOk ? "Within input" : "Exceeds input"}
                  </span>
                )}
                {hasManualSnow && (
                  <span
                    className={`rounded px-2 py-1 font-semibold ${
                      manualSnowOk
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300"
                    }`}
                  >
                    Manual Snow {parsedManualSnow} psf vs {designSnowPsf} psf ground design:{" "}
                    {manualSnowOk ? "Within input" : "Exceeds input"}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import React, { useState } from "react";

export function ZipCodeValidator({ regionsData, designSnowPsf = 10, designWindMph = 115 }: { regionsData: any; designSnowPsf?: number; designWindMph?: number }) {
  const [zip, setZip] = useState("79852");
  const prefix = zip.trim().slice(0, 3);
  const match = regionsData.regions.find((r: any) => r.zip_prefixes.includes(prefix)) || regionsData.regions[0];
  const windOk = designWindMph >= match.wind_v_ult_mph;
  const snowOk = Math.max(20, designSnowPsf) >= match.ground_snow_psf;

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold uppercase tracking-wider text-stone-700">Check Compatibility for Your ZIP Code</span>
        <input value={zip} onChange={(e) => setZip(e.target.value)} maxLength={5} placeholder="Enter ZIP" className="font-mono rounded border border-stone-300 px-2.5 py-1 w-28" />
      </div>
      <div className="p-3 rounded-lg bg-stone-50 border border-stone-100 space-y-1">
        <div className="font-semibold text-stone-900">{match.label} · IECC Zone {match.iecc_zone}</div>
        <div className="font-mono text-[11px]">
          Wind: {match.wind_v_ult_mph} mph ({windOk ? "PASS" : "REQUIRES UPGRADE"}) · Snow: {match.ground_snow_psf} psf ({snowOk ? "PASS" : "REQUIRES UPGRADE"}) · Frost: {match.frost_in}"
        </div>
        <p className="text-stone-600">{match.permit_note}</p>
      </div>
    </div>
  );
}

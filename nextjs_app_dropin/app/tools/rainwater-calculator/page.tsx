"use client";
import React, { useState } from "react";

export default function RainwaterCalculatorPage() {
  const [roofSqft, setRoofSqft] = useState(576);
  const [rainIn, setRainIn] = useState(12.13); // Terlingua TX NOAA normal
  const gal = Math.round(roofSqft * rainIn * 0.623 * 0.85);
  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Off-Grid Metal Roof Rainwater Catchment Calculator</h1>
      <p className="text-sm text-stone-600">Uses TWDB formula (0.623 gal/sq ft/in × 0.85 conservative metal roof runoff coefficient).</p>
      <div className="bg-white rounded-xl border border-stone-200 p-5 grid grid-cols-2 gap-4 text-sm">
        <label className="block">Roof Footprint (sq ft)<input type="number" value={roofSqft} onChange={(e) => setRoofSqft(Number(e.target.value))} className="mt-1 w-full rounded border p-2 font-mono" /></label>
        <label className="block">Annual Rainfall (in)<input type="number" step="0.1" value={rainIn} onChange={(e) => setRainIn(Number(e.target.value))} className="mt-1 w-full rounded border p-2 font-mono" /></label>
      </div>
      <div className="p-5 rounded-xl bg-sky-50 border border-sky-200 font-mono text-sky-900 text-lg font-bold">
        Estimated Annual Harvest: {gal.toLocaleString()} gallons / year
      </div>
    </main>
  );
}

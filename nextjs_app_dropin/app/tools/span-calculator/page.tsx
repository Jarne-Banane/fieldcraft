"use client";
import React, { useState } from "react";

export default function SpanCalculatorPage() {
  const [size, setSize] = useState("2x8");
  const [spacing, setSpacing] = useState(16);
  const [spanFt, setSpanFt] = useState(11.5);
  // Verified 2021 IRC R502.3.1(2) SYP #2 40 psf LL / 10 psf DL max spans (ft)
  const SYP2: Record<string, Record<number, number>> = {
    "2x6": { 12: 10.25, 16: 9.33, 24: 7.58 },
    "2x8": { 12: 13.5,  16: 11.83, 24: 9.67 },
    "2x10": { 12: 16.17, 16: 14.0, 24: 11.42 },
    "2x12": { 12: 19.08, 16: 16.5, 24: 13.5 },
  };
  const maxFt = SYP2[size][spacing];
  const dcr = spanFt / maxFt;
  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Free 2021 IRC Joist Span Calculator (Fieldcraft)</h1>
      <p className="text-sm text-stone-600">Instant Southern Pine #2 living-area floor joist check (40 psf live, 10 psf dead, L/360) per 2021 IRC Table R502.3.1(2).</p>
      <div className="bg-white rounded-xl border border-stone-200 p-5 grid grid-cols-3 gap-4 text-sm">
        <select value={size} onChange={(e) => setSize(e.target.value)} className="rounded border p-2">
          <option value="2x6">2x6 SYP #2</option><option value="2x8">2x8 SYP #2</option><option value="2x10">2x10 SYP #2</option><option value="2x12">2x12 SYP #2</option>
        </select>
        <select value={spacing} onChange={(e) => setSpacing(Number(e.target.value))} className="rounded border p-2">
          <option value={12}>12" o.c.</option><option value={16}>16" o.c.</option><option value={24}>24" o.c.</option>
        </select>
        <input type="number" step="0.25" value={spanFt} onChange={(e) => setSpanFt(Number(e.target.value))} className="rounded border p-2 font-mono" />
      </div>
      <div className={`p-5 rounded-xl border font-mono ${dcr <= 1 ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-red-50 border-red-200 text-red-900"}`}>
        <strong>{dcr <= 1 ? "PASS" : "FAIL"}</strong> · Actual: {spanFt.toFixed(2)} ft vs. IRC Max: {maxFt.toFixed(2)} ft · DCR: {dcr.toFixed(3)}
      </div>
    </main>
  );
}

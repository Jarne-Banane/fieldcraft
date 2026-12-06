"use client";
import React, { useState } from "react";

export default function CutListOptimizerPage() {
  const [cutIn, setCutIn] = useState(93);
  const [qty, setQty] = useState(12);
  const stockIn = 240; // 20-ft McCoy's SYP #2 bulk deal ($13.93)
  const perBoard = Math.max(1, Math.floor((stockIn + 0.125) / (cutIn + 0.125)));
  const boards = Math.ceil(qty / perBoard);
  const wastePct = (((boards * stockIn - qty * cutIn) / (boards * stockIn)) * 100).toFixed(1);
  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">1D Lumber Cut-List &amp; McCoy's 20-ft SYP Optimizer</h1>
      <div className="bg-white rounded-xl border border-stone-200 p-5 grid grid-cols-2 gap-4 text-sm">
        <label className="block">Cut Length (in)<input type="number" value={cutIn} onChange={(e) => setCutIn(Number(e.target.value))} className="mt-1 w-full rounded border p-2 font-mono" /></label>
        <label className="block">Quantity<input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="mt-1 w-full rounded border p-2 font-mono" /></label>
      </div>
      <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 font-mono text-stone-900">
        Buy <strong>{boards}× 20-ft boards</strong> ({perBoard} cuts/board) · Est. SYP #2 Bulk Cost: <strong>${(boards * 13.93).toFixed(2)}</strong> · Waste: {wastePct}%
      </div>
    </main>
  );
}

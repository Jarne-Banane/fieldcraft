"use client";
import React, { useState } from "react";

export function FieldBuildLogForm({ projectSlug, onSubmit }: { projectSlug: string; onSubmit: (entry: any) => void }) {
  const [builder, setBuilder] = useState("");
  const [hours, setHours] = useState("36");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  return (
    <form
      className="rounded-xl border border-stone-200 bg-white p-4 space-y-3 text-xs"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ projectSlug, builder, actualHours: Number(hours), actualCostUsd: Number(cost), notes, date: new Date().toISOString().slice(0, 10) });
        setNotes("");
      }}
    >
      <div className="font-bold uppercase tracking-wider text-stone-700">Submit AI-to-Reality Field Build Log</div>
      <div className="grid grid-cols-3 gap-2">
        <input value={builder} onChange={(e) => setBuilder(e.target.value)} placeholder="Builder / Handle" className="rounded border border-stone-300 px-2 py-1.5" required />
        <input value={hours} onChange={(e) => setHours(e.target.value)} type="number" placeholder="Actual Hours" className="rounded border border-stone-300 px-2 py-1.5" required />
        <input value={cost} onChange={(e) => setCost(e.target.value)} type="number" placeholder="Actual Cost ($)" className="rounded border border-stone-300 px-2 py-1.5" required />
      </div>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="What broke, took longer, or beat the BOM?" className="w-full rounded border border-stone-300 px-2 py-1.5" required />
      <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-stone-900 text-white font-semibold hover:bg-stone-700">Log Field Verification</button>
    </form>
  );
}

"use client";
import React from "react";

export function SoloBuilderBadges({ realism }: { realism: any }) {
  if (!realism) return null;
  return (
    <div className="flex flex-wrap gap-2 text-xs font-mono">
      <span className="px-2.5 py-1 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
        Max Lift: <strong>{realism.heaviest_single_lift_lb} lb</strong>
      </span>
      <span className="px-2.5 py-1 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
        Trailer: <strong>{realism.vehicle_class}</strong>
      </span>
      <span className="px-2.5 py-1 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
        Tools: <strong>{realism.tool_tier}</strong>
      </span>
      <span className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900">
        {realism.permit_threshold}
      </span>
    </div>
  );
}

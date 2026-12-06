"use client";
import React from "react";

export function StayInPrototypeBanner({ projectName, bookingUrl = "#direct-booking" }: { projectName: string; bookingUrl?: string }) {
  return (
    <div className="rounded-xl border border-[#C4552D]/30 bg-[#FAF8F5] p-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#C4552D] font-bold">Living Showroom · Terlingua, TX</div>
        <h3 className="text-base font-bold text-stone-900 mt-0.5">Sleep in the physical {projectName} prototype before you build it.</h3>
        <p className="text-xs text-stone-600 mt-1">Test off-grid solar, desert thermal performance, and dark-sky views firsthand in Brewster County.</p>
      </div>
      <a href={bookingUrl} className="px-4 py-2 rounded-lg bg-[#C4552D] text-white text-xs font-semibold hover:opacity-90 transition">
        Book Prototype Stay →
      </a>
    </div>
  );
}

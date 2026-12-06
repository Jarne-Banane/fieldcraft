import React from "react";

export function EngineeringDisclaimer() {
  return (
    <footer className="mt-12 border-t border-stone-200 pt-6 pb-16 text-xs text-stone-500 space-y-2">
      <p>
        <strong>Open-Source Educational Reference (Not a PE Stamp):</strong> Automated 2021 IRC, AWC NDS, ASCE 7-22, and 2021 IECC checks are engineering design aids and do not replace local AHJ permitting or a licensed Professional Engineer where required.
      </p>
      <p className="font-mono text-[11px]">
        Code: MIT License · Plans &amp; 3D Models: CERN-OHL-S v2 / CC-BY-SA 4.0 · Fieldcraft / Open Building Atlas
      </p>
    </footer>
  );
}

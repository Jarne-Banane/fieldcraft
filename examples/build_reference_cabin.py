#!/usr/bin/env python3
"""
Build the reference 12x16 Fieldcraft Anti-Slop Micro-Cabin (.glb).
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from fieldcraft_geom.presets import export_reference_micro_cabin  # noqa: E402


def main() -> None:
    out_glb = ROOT / "examples" / "output" / "reference_micro_cabin.glb"
    path = export_reference_micro_cabin(out_glb)
    size_kb = path.stat().st_size / 1024.0
    print(f"Compiled reference micro-cabin: {path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()

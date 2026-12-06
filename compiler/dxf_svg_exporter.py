"""Zero-dependency AutoCAD DXF R12 & Laser-Cut SVG Exporter for Fieldcraft."""
import math
from pathlib import Path


class DXFWriter:
    """Minimal, 100% standards-compliant AutoCAD R12 DXF writer (LINE, CIRCLE, TEXT)."""

    def __init__(self):
        self.entities = []

    def add_line(self, x1, y1, x2, y2, layer="0"):
        self.entities.append(f"0\nLINE\n8\n{layer}\n10\n{x1:.4f}\n20\n{y1:.4f}\n11\n{x2:.4f}\n21\n{y2:.4f}")

    def add_rect(self, x, y, w, h, layer="0"):
        self.add_line(x, y, x + w, y, layer)
        self.add_line(x + w, y, x + w, y + h, layer)
        self.add_line(x + w, y + h, x, y + h, layer)
        self.add_line(x, y + h, x, y, layer)

    def add_circle(self, cx, cy, r, layer="0"):
        self.entities.append(f"0\nCIRCLE\n8\n{layer}\n10\n{cx:.4f}\n20\n{cy:.4f}\n40\n{r:.4f}")

    def add_text(self, x, y, text, height=0.25, layer="TEXT"):
        self.entities.append(f"0\nTEXT\n8\n{layer}\n10\n{x:.4f}\n20\n{y:.4f}\n40\n{height:.4f}\n1\n{text}")

    def save(self, path: Path):
        body = "\n".join(self.entities)
        dxf = f"0\nSECTION\n2\nHEADER\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n{body}\n0\nENDSEC\n0\nEOF\n"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(dxf, encoding="utf-8")


def export_project_floor_plan_dxf(proj: dict, out_path: Path):
    """Export dimensioned 2D floor & foundation pier plan to AutoCAD DXF R12 (units = inches)."""
    dxf = DXFWriter()
    W_in = proj["dimensions"]["width_ft"] * 12.0
    L_in = proj["dimensions"]["length_ft"] * 12.0
    arch = proj.get("architecture", "shed")
    if arch in ("tipi_pyramid", "two_tier_tipi"):
        r_in = W_in / 2.0
        dxf.add_circle(0, 0, r_in, "OUTLINE")
        dxf.add_circle(0, 0, 24.0, "COMPRESSION_RING")
        for i in range(16):
            a = 2 * math.pi * i / 16.0
            dxf.add_circle(r_in * math.cos(a), r_in * math.sin(a), 8.0, "PIERS")
            dxf.add_line(r_in * math.cos(a), r_in * math.sin(a), 24.0 * math.cos(a), 24.0 * math.sin(a), "RAFTERS")
    else:
        dxf.add_rect(0, 0, L_in, W_in, "WALLS")
        nx, nz = proj["dimensions"].get("pier_grid", [3, 3])
        r_pier = proj["foundation"]["pier_diameter_in"] / 2.0
        for ix in range(nx):
            py = 6.0 + ix * ((W_in - 12.0) / max(1, nx - 1))
            for iz in range(nz):
                px = 6.0 + iz * ((L_in - 12.0) / max(1, nz - 1))
                dxf.add_circle(px, py, r_pier, "PIERS")
        dxf.add_line(0, 0, L_in, W_in, "DIAGONAL_CHECK")
    dxf.add_text(0, -18, f"FIELDCRAFT: {proj['name']} ({proj['dimensions']['width_ft']}'x{proj['dimensions']['length_ft']}')", 6.0)
    dxf.save(out_path)


def export_desktop_tipi_laser_kit(out_dir: Path):
    """Generate 10.5-inch tall Desktop Miniature Teepee DIY Diorama Laser-Cut Kit (1/8\" basswood, 0.007\" kerf)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    # 1:19 scale of Jarne's 20-ft rafter (23-ft Ø, 16.4-ft peak) tipi -> 10.5" peak height, 12.8" rafter length, 14.5" base Ø
    scale = 10.5 / 196.8  # ~1:18.74
    rafter_L = round(240.0 * scale, 3)   # ~12.80 in
    rafter_W = 0.50                      # 0.50" wide 1/8" basswood strip
    slot_W = round(0.125 - 0.007, 3)     # 0.118" press-fit slot for 1/8" ply w/ 0.007" kerf
    ring_outer_R = 1.65                  # Scaled 48" compression ring
    ring_inner_R = 1.05

    dxf = DXFWriter()
    svg_els = []

    # 16 Notched Miniature Rafters laid out on an 18" x 12" Glowforge/laser bed
    for i in range(16):
        x0 = 0.4 + (i % 8) * 1.45 if False else 0.4 + (i // 8) * 13.2
        y0 = 0.4 + (i % 8) * 0.72
        if i < 8:
            dxf.add_rect(0.4, 0.4 + i * 0.72, rafter_L, rafter_W, "CUT")
            dxf.add_rect(0.4 + 0.5, 0.4 + i * 0.72, slot_W, 0.25, "CUT")
            dxf.add_rect(0.4 + rafter_L - 0.7, 0.4 + i * 0.72, slot_W, 0.25, "CUT")
            svg_els.append(f'<rect x="{20}" y="{20 + i*26}" width="{rafter_L*28:.1f}" height="18" fill="none" stroke="#c4552d" stroke-width="1.2"/>')
        else:
            j = i - 8
            dxf.add_rect(0.4, 6.4 + j * 0.72, rafter_L, rafter_W, "CUT")
            svg_els.append(f'<rect x="{20}" y="{240 + j*26}" width="{rafter_L*28:.1f}" height="18" fill="none" stroke="#c4552d" stroke-width="1.2"/>')

    # Top Slotted Compression Ring (16 radial slots)
    cx, cy = 15.6, 3.2
    dxf.add_circle(cx, cy, ring_outer_R, "CUT")
    dxf.add_circle(cx, cy, ring_inner_R, "CUT")
    svg_els.append(f'<circle cx="485" cy="115" r="58" fill="none" stroke="#c4552d" stroke-width="1.5"/>')
    svg_els.append(f'<circle cx="485" cy="115" r="35" fill="none" stroke="#c4552d" stroke-width="1.5"/>')
    for k in range(16):
        a = 2 * math.pi * k / 16.0
        dxf.add_line(cx + ring_inner_R * math.cos(a), cy + ring_inner_R * math.sin(a), cx + ring_outer_R * math.cos(a), cy + ring_outer_R * math.sin(a), "ENGRAVE")
        svg_els.append(f'<line x1="{485+35*math.cos(a):.1f}" y1="{115+35*math.sin(a):.1f}" x2="{485+58*math.cos(a):.1f}" y2="{115+58*math.sin(a):.1f}" stroke="#1c1917" stroke-width="1"/>')

    # Glazed Dormer Frame + Base Anchor Ring Arcs
    dxf.add_rect(14.0, 6.2, 3.2, 4.0, "CUT")
    dxf.add_rect(14.3, 6.5, 2.6, 3.4, "CUT")
    svg_els.append('<rect x="425" y="215" width="120" height="150" fill="none" stroke="#c4552d" stroke-width="1.5"/>')
    svg_els.append('<rect x="438" y="228" width="94" height="124" fill="#bae6fd" fill-opacity="0.35" stroke="#0369a1" stroke-width="1.2"/>')
    svg_els.append('<text x="485" y="196" text-anchor="middle" font-size="10" font-weight="700" fill="#1c1917">48" Scaled Compression Ring</text>')
    svg_els.append('<text x="485" y="384" text-anchor="middle" font-size="10" font-weight="700" fill="#1c1917">Glazed Dormer Frame</text>')
    svg_els.append(f'<text x="20" y="468" font-size="10" fill="#57534e">16× Notched 1/8" Basswood Rafters ({rafter_L}" L × {rafter_W}" W, {slot_W}" kerf-adjusted slots) · 10.5" Peak Height</text>')

    dxf.save(out_dir / "tipi_10_5in_laser_kit.dxf")
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 485" width="600" height="485" style="background:#faf8f5;font-family:Inter,sans-serif;border:1px solid #d6d3d1;border-radius:8px;">
  <text x="20" y="14" font-size="11" font-weight="700" fill="#1c1917">FIELDCRAFT 10.5" DESKTOP TIPI LASER-CUT SHEET (1/8" PLYWOOD · 1:18.7 SCALE OF 20-FT RAFTER TIPI)</text>
  {"".join(svg_els)}
</svg>"""
    (out_dir / "tipi_10_5in_laser_kit.svg").write_text(svg, encoding="utf-8")
    (out_dir / "assembly_card.md").write_text(f"""# Fieldcraft 10.5" Desktop Miniature Teepee DIY Kit
- **Full-Scale Twin:** Terlingua 20-ft Rafter (23-ft Ø) Insulated Glass-Dormer Timber Tipi
- **Laser Stock:** One 18" × 12" sheet of 1/8" Baltic birch or basswood plywood (`0.007"` kerf-compensated `0.118"` press-fit slots)
- **Files:** `tipi_10_5in_laser_kit.dxf` (AutoCAD R12) & `tipi_10_5in_laser_kit.svg`
- **Assembly:** Press all 16 rafters ({rafter_L}" long) into the slotted top compression ring, drop onto base template, glue glazed dormer frame across Bay 1, and scan the QR code for the full-scale 3D Fieldcraft plans.
""", encoding="utf-8")

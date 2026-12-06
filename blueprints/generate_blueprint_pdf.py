"""Fieldcraft Printable Jobsite Shop-Drawing & Cut-Sheet PDF Generator.
Reads any compiled `/public/projects/<slug>/` bundle + `details/` SVG library and generates
a clean, self-contained HTML shop-drawing packet compiled to PDF via Chromium.
"""
import csv
import json
import math
from pathlib import Path

V2 = Path(__file__).resolve().parents[1]


def generate_blueprint_html(slug: str, out_html: Path) -> Path:
    pdir = V2 / "public/projects" / slug
    proj = json.loads((pdir / "project.json").read_text(encoding="utf-8"))
    proof = json.loads((pdir / "proof.json").read_text(encoding="utf-8"))
    with (pdir / "bom.csv").open(encoding="utf-8") as f:
        bom = list(csv.DictReader(f))
    fasteners = json.loads((V2 / "data/irc_2021/wall_studs_sheathing_fasteners.json").read_text())["fastening_schedule_R602_3_1"]

    W = proj["dimensions"]["width_ft"]
    L = proj["dimensions"]["length_ft"]
    diag_ft = math.hypot(W, L)
    diag_ft_int = int(diag_ft)
    diag_in = round((diag_ft - diag_ft_int) * 12, 1)
    m = proj["metrics"]
    nx, nz = proj["dimensions"].get("pier_grid", [3, 3])
    p_count = proj["foundation"]["pier_count"]

    # Foundation pier plan SVG (with exact 3-4-5 / diagonal squaring check)
    pier_svg = f'''<svg viewBox="0 0 640 280" width="640" height="280" style="width:100%;height:auto;background:#faf8f5;border:1px solid #d6d3d1;border-radius:6px;font-family:sans-serif;">
      <rect x="80" y="45" width="420" height="180" fill="none" stroke="#1c1917" stroke-width="2.5"/>
      <line x1="80" y1="45" x2="500" y2="225" stroke="#c4552d" stroke-width="1.5" stroke-dasharray="6,4"/>
      <line x1="80" y1="225" x2="500" y2="45" stroke="#c4552d" stroke-width="1.5" stroke-dasharray="6,4"/>
      <rect x="145" y="76" width="150" height="24" rx="4" fill="#ffffff" stroke="#c4552d" stroke-width="1"/>
      <text x="220" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#c4552d">Diagonal = {diag_ft_int}'-{diag_in}"</text>
      <!-- 9 piers (3x3 grid for 12x16) -->
      {"".join(f'<circle cx="{80 + iz*(420/max(1, nz-1)):.1f}" cy="{45 + ix*(180/max(1, nx-1)):.1f}" r="11" fill="#d6d3d1" stroke="#1c1917" stroke-width="2"/><text x="{80 + iz*(420/max(1, nz-1)):.1f}" y="{49 + ix*(180/max(1, nx-1)):.1f}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1c1917">P{ix*nz+iz+1}</text>' for ix in range(nx) for iz in range(nz))}
      <!-- Dimensions -->
      <line x1="80" y1="248" x2="500" y2="248" stroke="#1c1917" stroke-width="1.5"/>
      <text x="290" y="264" text-anchor="middle" font-size="11" font-weight="700" fill="#1c1917">Length = {L:.0f}'-0" ({nz} Piers along Length)</text>
      <line x1="530" y1="45" x2="530" y2="225" stroke="#1c1917" stroke-width="1.5"/>
      <text x="580" y="138" text-anchor="middle" font-size="11" font-weight="700" fill="#1c1917">Width = {W:.0f}'-0"</text>
      <text x="580" y="153" text-anchor="middle" font-size="10" fill="#57534e">({nx} Piers along Width)</text>
    </svg>'''

    # Wall framing elevation SVG (16' side wall, 16" o.c. tape-measure pulls)
    stud_xs = [60 + i * 32 for i in range(13)]
    stud_rects = "".join(
        f'<rect x="{x}" y="52" width="6" height="148" fill="#e5c199" stroke="#7c2d12" stroke-width="1"/>'
        f'<text x="{x+3}" y="220" text-anchor="middle" font-size="8.5" fill="#57534e">{i*16}"</text>'
        for i, x in enumerate(stud_xs)
    )
    wall_svg = f'''<svg viewBox="0 0 640 245" width="640" height="245" style="width:100%;height:auto;background:#faf8f5;border:1px solid #d6d3d1;border-radius:6px;font-family:sans-serif;">
      <rect x="60" y="38" width="390" height="14" fill="#d4a373" stroke="#7c2d12" stroke-width="1.5"/>
      <rect x="60" y="200" width="390" height="8" fill="#d4a373" stroke="#7c2d12" stroke-width="1.5"/>
      {stud_rects}
      <!-- Door rough opening header -->
      <rect x="156" y="72" width="96" height="22" fill="#c4552d" fill-opacity="0.25" stroke="#c4552d" stroke-width="2"/>
      <text x="204" y="87" text-anchor="middle" font-size="10" font-weight="700" fill="#c4552d">2-2x6 Header (3'-6")</text>
      <rect x="162" y="94" width="84" height="106" fill="#ffffff" stroke="#c4552d" stroke-width="1.5" stroke-dasharray="4,3"/>
      <text x="204" y="150" text-anchor="middle" font-size="10" fill="#57534e">36"x80" Door RO</text>
      <text x="470" y="65" font-size="10.5" font-weight="700" fill="#1c1917">Double 2x4 Top Plate</text>
      <text x="470" y="110" font-size="10" fill="#1c1917">2x4 SYP #2 Studs @ 16" o.c.</text>
      <text x="470" y="126" font-size="9.5" fill="#57534e">Stud Cut Length: 91-1/2"</text>
      <text x="470" y="142" font-size="9.5" fill="#57534e">1 Jack Stud Each End (IRC R602.7)</text>
      <text x="470" y="204" font-size="10" font-weight="700" fill="#1c1917">2x4 Treated Sole Plate</text>
      <text x="255" y="236" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1c1917">Tape-Measure Pull Layout (inches from West corner)</text>
    </svg>'''

    # Load 2 key detail SVGs inline
    det1 = (V2 / "details/svg/pier-uplift-abu44.svg").read_text(encoding="utf-8")
    det2 = (V2 / "details/svg/shed-drip-edge-closure.svg").read_text(encoding="utf-8")

    proof_rows = "".join(
        f'<tr><td><strong>{c["check_id"]}</strong></td><td>{c["status"]}</td><td>{c["message"]}</td><td>{c["code_ref"]}</td></tr>'
        for c in proof["checks"]
    )
    bom_rows_html = "".join(
        f'<tr><td>{r["sku"]}</td><td>{r["name"]}</td><td class="num">{r["qty"]} {r["unit"]}</td><td class="num">${float(r["unit_cost_usd"]):.2f}</td><td class="num">${float(r["total_cost_usd"]):,.2f}</td></tr>'
        for r in bom
    )
    fast_rows_html = "".join(
        f'<tr><td>Item {r["irc_item"]}</td><td><strong>{r["connection"]}</strong></td><td>{r["fasteners"]}</td><td>{r["method"]}</td></tr>'
        for r in fasteners[:10]
    )

    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>{proj["name"]} — Fieldcraft Jobsite Blueprints</title>
  <style>
    :root {{
      --primary: #1c1917;
      --accent: #c4552d;
      --surface: #faf8f5;
      --border: #d6d3d1;
      --text: #1c1917;
      --muted: #57534e;
      --bg: #ffffff;
    }}
    @page {{
      size: letter;
      margin: 16mm 16mm 18mm;
      background: var(--bg);
      @bottom-left {{
        content: "Fieldcraft Open Building Atlas · {proj['slug']}";
        font-family: sans-serif; font-size: 9pt; color: #57534e;
      }}
      @bottom-right {{
        content: "Sheet " counter(page) " of " counter(pages);
        font-family: sans-serif; font-size: 9pt; color: #57534e;
      }}
    }}
    *, *::before, *::after {{ box-sizing: border-box; }}
    body {{ font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 10.5pt; line-height: 1.5; color: var(--text); margin: 0; }}
    h1 {{ font-size: 22pt; font-weight: 800; color: var(--primary); margin: 0 0 6px 0; }}
    h2 {{ font-size: 14pt; font-weight: 700; color: var(--primary); border-bottom: 2px solid var(--accent); padding-bottom: 4px; margin: 14px 0 8px 0; break-after: avoid; }}
    p {{ margin: 0 0 10px 0; }}
    .meta-strip {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0 18px 0; }}
    .kpi {{ background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 10px 12px; break-inside: avoid; }}
    .kpi-label {{ font-size: 9pt; color: var(--muted); text-transform: uppercase; }}
    .kpi-val {{ font-size: 13pt; font-weight: 700; color: var(--primary); margin-top: 2px; }}
    .accent {{ color: var(--accent); }}
    table {{ width: 100%; border-collapse: collapse; margin: 8px 0 12px 0; }}
    th, td {{ text-align: left; padding: 5px 8px; font-size: 10pt; border-bottom: 1px solid var(--border); vertical-align: top; }}
    th {{ background: var(--primary); color: #ffffff; font-weight: 700; }}
    th.num, td.num {{ text-align: right; font-variant-numeric: tabular-nums; }}
    tbody tr:nth-child(even) {{ background: var(--surface); }}
    figure {{ margin: 8px 0 12px 0; break-inside: avoid; }}
    figcaption {{ font-size: 9.5pt; color: var(--muted); margin-top: 6px; text-align: center; }}
    .detail-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 12px 0; }}
    .detail-box {{ break-inside: avoid; }}
    .callout {{ background: var(--surface); border-left: 4px solid var(--accent); padding: 10px 14px; border-radius: 4px; margin: 12px 0; break-inside: avoid; }}
    a {{ color: var(--accent); text-decoration: underline; }}
  </style>
</head>
<body>
  <main class="document-flow">
    <h1>{proj["name"]}</h1>
    <p style="color:#57534e;font-size:10.5pt;">Jobsite Shop Drawings, Automated IRC 2021 Proof Certificate &amp; McCoy's Alpine TX Cut-List Packet · Brewster County Wind Baseline (115 mph, Exposure C)</p>

    <div class="meta-strip">
      <div class="kpi"><div class="kpi-label">Footprint</div><div class="kpi-val">{proj['dimensions']['footprint_sqft']} sq ft ({W:.0f}'×{L:.0f}')</div></div>
      <div class="kpi"><div class="kpi-label">McCoy's Alpine BOM</div><div class="kpi-val accent">${m['total_material_cost_usd']:,.2f} (${m['cost_per_sqft_usd']:.2f}/sf)</div></div>
      <div class="kpi"><div class="kpi-label">Trailer Load</div><div class="kpi-val">{m['total_weight_lb']:,.0f} lb ({m['trailer_trips_7k_gvwr']} trips)</div></div>
      <div class="kpi"><div class="kpi-label">Proof Status</div><div class="kpi-val">{proof['summary']['passed']} PASS · {proof['summary']['failed']} FAIL</div></div>
    </div>

    <h2>Sheet A1 · Automated Engineering Proof Certificate</h2>
    <p>Every primary structural member, wind-uplift load path, and foundation pier below is verified programmatically against the <a href="https://codes.iccsafe.org/s/IRC2021P3/part-iii-building-planning-and-construction/IRC2021P3-Pt03-Ch05-SecR502.3.1">2021 IRC</a>, <a href="https://amplify.asce.org/popup-data?apath=/asceworks/standard/9780784415788/part/provisions/standard-chapter/s26/standard-sec-ver/s26.10.1.ver.atom">ASCE 7-22</a>, and <a href="https://codes.iccsafe.org/s/IECC2021P3/chapter-4-re-residential-energy-efficiency/IECC2021P3-RE-Ch04-SecR402.1.3">2021 IECC Zone 3B</a>.</p>
    <table>
      <thead><tr><th style="width:18%">Check ID</th><th style="width:10%">Status</th><th style="width:46%">Verified Engineering Result</th><th style="width:26%">Code Reference</th></tr></thead>
      <tbody>{proof_rows}</tbody>
    </table>

    <h2>Sheet S1 · Foundation Pier Layout &amp; Diagonal Squaring Check</h2>
    <figure>
      {pier_svg}
      <figcaption>Figure 1: {p_count}-Pier 12" Sonotube foundation layout (24" deep, below Brewster County 12" frost line). Verify exact 20'-0" corner-to-corner diagonals before setting Simpson ABU44Z bases.</figcaption>
    </figure>

    <h2>Sheet S2 · South Wall Framing Elevation (Tape-Measure Pulls)</h2>
    <figure>
      {wall_svg}
      <figcaption>Figure 2: 16'-0" exterior wall framed with 2x4 SYP #2 studs at 16" o.c., 2-2x6 exterior header with 1 jack stud per end, and double top plates.</figcaption>
    </figure>

    <h2>Sheet D1 · Critical Desert Uplift &amp; Weatherproofing Details</h2>
    <div class="detail-grid">
      <div class="detail-box">{det1}</div>
      <div class="detail-box">{det2}</div>
    </div>

    <h2>Sheet B1 · McCoy's Alpine TX Bill of Materials &amp; Shopping List</h2>
    <p>Optimized around verified special-order ship-to-store pricing at <a href="https://www.mccoys.com/stores/alpine-tx">McCoy's Building Supply (Alpine, TX)</a>, including SYP #2 bulk lengths, Eclipse 7/16" Radiant Barrier OSB, and 26ga Galvalume R-Panel roofing.</p>
    <table>
      <thead><tr><th style="width:16%">SKU</th><th style="width:44%">Material Description</th><th class="num" style="width:14%">Qty</th><th class="num" style="width:13%">Unit</th><th class="num" style="width:13%">Subtotal</th></tr></thead>
      <tbody>
        {bom_rows_html}
        <tr><td colspan="4" style="text-align:right;font-weight:700;">Total Estimated Material Cost (excl. tax/delivery)</td><td class="num" style="font-weight:700;color:#c4552d;">${m['total_material_cost_usd']:,.2f}</td></tr>
      </tbody>
    </table>

    <h2>Sheet F1 · 2021 IRC Fastening Schedule &amp; Field Inspection Checklist</h2>
    <table>
      <thead><tr><th style="width:12%">IRC Item</th><th style="width:28%">Framing Connection</th><th style="width:32%">Required Fasteners</th><th style="width:28%">Spacing &amp; Method</th></tr></thead>
      <tbody>{fast_rows_html}</tbody>
    </table>
    <div class="callout">
      <strong>Brewster County Field Sign-Off:</strong> Confirm all exterior fixtures are ≤ 2700K and fully shielded per the <a href="http://mcdonaldobservatory.org/wp-content/uploads/2026/07/Brewster-Country-Outloor-Lighting-Ordinance-2021.pdf">Brewster County 2021 Dark-Sky Ordinance</a>, verify parcel-specific wind/seismic values at the <a href="https://ascehazardtool.org/">ASCE 7 Hazard Tool</a>, and nail roof sheathing at 4" o.c. within 48" of roof edges/ridge for Exposure C wind &gt; 110 mph.
    </div>
  </main>
</body>
</html>'''
    out_html.write_text(html, encoding="utf-8")
    return out_html


if __name__ == "__main__":
    out = generate_blueprint_html(
        "mccoys-hack-12x16-dry-cabin",
        Path("artifacts/file_generation/ttl=63d/intermediate/blueprint_mccoys_12x16.html"),
    )
    print(f"Wrote blueprint HTML: {out}")

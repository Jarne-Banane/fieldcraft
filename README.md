# Fieldcraft / Open Building Atlas

**Formal verification and local supply-chain grounding for AI-designed buildings.**

Live catalog & interactive 3D inspector: [fieldcraft-shelters.netlify.app](https://fieldcraft-shelters.netlify.app/)

---

## Explore the design studies

[Arrange a camp](https://fieldcraft-shelters.netlify.app/site-plan/) · [Separate the pavilion layers](https://fieldcraft-shelters.netlify.app/projects/ocotillo-24-hyperboloid/#explode) · [Look around the Outpost](https://fieldcraft-shelters.netlify.app/projects/chihuahuan-12x24-outpost/#inside)

The interactive studies use 18 furnished or utility models. Two Alpine house studies appear separately in the library. Featured landscapes are concept renderings. The interior panorama, close views, plan thumbnails and interactive assemblies all use the browser model geometry. See [the rendering guide](scripts/stills/README.md) to reproduce the camera views.

The site planner stores layouts on the device when saved. Its share link encodes lot dimensions, design identifiers, positions and angles. It checks for overlapping outer rectangles and adds the original shell or utility materials once per placement. The build checks the sum for each design against its catalog entry. Estimates omit labor, land, connections and changes to the source designs. Dimensions and layouts are illustrative and need site-specific engineering and permit review before construction.

Run the model and layout checks with Node.js 24 after installing dependencies.

```sh
node scripts/check-atelier.mjs
node scripts/check-land.mjs
node scripts/check-planner.mjs
npm run build
```

## Why This Exists

Generative models can produce a compelling cabin rendering in ten seconds. Almost none of those buildings survive contact with a structural engineer, a lumberyard counter, or a 115 mph desert wind gust. They specify 19-foot rafters that no regional yard stocks, omit shear paths around wide glazing, ignore uplift on shallow piers, and hallucinate material costs off outdated national averages.

Fieldcraft (also referred to as **Open Building Atlas**) treats architecture the way formal proof assistants like Lean treat mathematics: **separate proposal from verification**.

An AI agent—or a human designer—can propose any parametric geometry, framing layout, or material swap. Nothing merges into the catalog until a deterministic, dual-runtime engineering engine proves that every member passes code, compiles a binary `.glb` model and cutlist from real regional supplier SKUs, and passes solo-builder constructability checks.

## Architecture Overview

Fieldcraft is split into four deterministic layers:

| Layer | Runtime | Responsibility |
| :--- | :--- | :--- |
| **Parametric Compiler** | Python 3.11+ | Compiles `building.spec.json` into watertight binary `.glb` meshes, stick-by-stick 1D/2D cutlists, and parametric SVG/PDF shop drawings. |
| **Dual Proof Engine** | Python + TypeScript | Independently evaluates structural, thermal, and site-compliance equations. CI enforces ≤ 0.5% numerical parity between both runtimes before merge. |
| **Supplier Matrix** | Versioned CSV / SQLite | Maps every structural member, connector, fastener, sheet good, glazing unit, and off-grid BOS component to real regional SKUs, stock lengths, and unit prices (`$/bf` and `$/sf`). |
| **Web Atlas & CI Bot** | Next.js + React Three Fiber + GitHub Actions | Renders verified `.glb` assemblies in-browser, exposes interactive BOMs and AI-vs-Reality Variance Ledgers, and runs automated PR verification and bounty scoring. |

### Engineering Standards Implemented

The proof engine currently encodes deterministic checks across six domains:

- **Wood Framing & Timber**: 2021 IRC prescriptive span tables and NDS 2024 ASD/LRFD bending, shear, bearing, and combined axial-bending equations (Douglas Fir-Larch, Southern Yellow Pine, SPF #2).
- **Wind & Lateral Resistance**: ASCE 7-22 Components & Cladding (Zones 1, 2, 3), Main Wind Force Resisting System (MWFRS), uplift anchorage, and lateral shear wall / diagonal bracing DCR.
- **Structural Steel**: AISC 360-22 flexure, shear, local buckling, moment-frame drift, and cantilever tip deflection ($L/360$ live, $L/240$ total) for long-span and cantilevered builds.
- **Thermal Envelope**: 2021 IECC Climate Zone 3B whole-assembly U-value, SHGC glazing limits, and peak cooling-load estimation (BTU/hr·ft²) for desert off-grid HVAC sizing.
- **Off-Grid Site & Utilities**: TCEQ on-site sewage facility (OSSF) sizing checks, IPC horizontal wet-vent compliance, rainwater cistern pad bearing, and dark-sky exterior lighting checks (≤ 2700K shielded fixtures for Brewster County / Big Bend sites).
- **Multi-Objective Optimization**: 60-to-106-design Pareto frontier sweep optimizing material cost (`$/sf`), structural DCR margin, thermal load, solo-builder lift weight, and cutlist waste.

## Local Supplier-Matrix Grounding

National cost estimators (RSMeans, generic per-square-foot averages) break down in remote regions where a single 2-hour flatbed delivery or an unstocked 20-foot beam blows the budget.

Fieldcraft grounds every Bill of Materials directly against regional supplier tables rather than synthetic averages. The reference dataset is anchored to **West Texas (Alpine / Terlingua, Brewster County)** across five catalogs:

1. **Lumber & Sheet Goods**: McCoy's Building Supply (Alpine, TX), refreshed locally via Playwright (`scripts/mccoys_alpine_scraper.py`) because cloud IPs are blocked. Tracks exact stock lengths (8, 10, 12, 16, 20 ft) and normalizes every line item to `$/bf` (dimensional lumber) and `$/sf` (sheathing, siding, roofing, skins).
2. **Steel, Roofing & Aggregate**: Regional structural steel shapes (W-beams, HSS columns), standing-seam / R-panel metal roofing, concrete, and caliche base.
3. **Structural Connectors & Fasteners**: Simpson Strong-Tie hangers, hurricane ties, hold-downs, SDWS structural screws, and anchor bolts.
4. **Off-Grid Solar, Inverter & BOS**: UL 1741-certified inverters, LiFePO4 server-rack battery banks, PV modules, racking, and balance-of-system switchgear.
5. **Glazing & Desert Envelope**: Low-SHGC insulated glass units (e.g., Cardinal LoE³-366), rigid foam, fiberglass/mineral wool, and vapor-open WRB.

### AI-vs-Reality Variance Ledger

Every design shipped to the field carries a `variance_ledger.json` file tracking predicted vs. actual field outcomes: lumberyard receipt totals, actual cut waste, member lift weights, and field framing modifications (such as wet-vent plumbing clearances around foundation sandwich beams). When real builds diverge from the model, the ledger feeds back into the proof engine as regression tests.

## Current Verified Catalog & Utility Pods

All buildings are modularized so off-grid mechanical systems can be swapped independently of the shell.

| Slug | Footprint | Structural System | Reference Status |
| :--- | :--- | :--- | :--- |
| `desert-micro-shelter` (Mojave 8×8) | 64 sq ft | 2×4 / 2×6 light-frame wood | Live on Atlas |
| `terlingua-12x16-basecamp` | 192 sq ft | 2×6 walls, shed roof, pier footing | Compiled v3 |
| `chihuahuan-12x24-outpost` | 288 sq ft | 2×6 walls, cantilevered shade porch | Compiled v2 |
| `bigbend-24x32-pueblo-hacienda` | 768 sq ft | Timber post-and-beam + infill | Compiled v2 |
| `terlingua-courtyard-tower` | Multi-level | Stacked timber frame + shade court | Compiled v1 |
| `rimshot-cantilever-observatory` | 616 sq ft + 392 sq ft deck | Twin W18×50 A992 spine, HSS 4×4×1/4 moment frame, 14-ft cantilever | 10/10 AISC/ASCE/IRC PASS ($33,477 shell / $49,534 turnkey) |

**Modular Utility Pods** (drop-in verified subsystems):

- `solar-battery-shed-4x8`: Insulated off-grid power enclosure sized for UL 1741 split-phase inverters and 48V LiFePO4 racks.
- `wet-vent-plumbing-wall-5x7`: Single-wall IPC-compliant horizontal wet-vent bathroom + kitchen rough-in module with optional shower-only graywater diverter stub.
- `rainwater-cistern-pad-2500gal`: Engineered gravel/concrete pad and tie-down spec for a 2,500-gallon vertical poly cistern (e.g., Enduraplas TLV02500).

## Repository Layout

```text
fieldcraft/
├── buildings/                  # Versioned building specs, proofs, .glb, cutlists, shop drawings
│   ├── desert-micro-shelter/
│   ├── terlingua-12x16-basecamp/
│   └── rimshot-cantilever-observatory/
├── pods/                       # Reusable off-grid utility modules
├── engine/
│   ├── py/fieldcraft/          # Python IRC/NDS/ASCE/AISC proof engine + .glb compiler
│   └── ts/src/                 # TypeScript verification mirror (runs in browser & CI)
├── suppliers/                  # Regional SKU/price CSV matrices + local refresh scrapers
├── web/                        # Next.js + React Three Fiber 3D viewer & leaderboard
├── AGENT_SPEC.md               # Formal protocol for external AI agents
└── BENCHMARK.md                # 5-level public AI Architecture Benchmark & scoring rubric
```

## Running a Build Proof Locally

### Prerequisites

- Python 3.11+ (`pip`)
- Node.js 20+ and `pnpm`

### 1. Clone and Install

```bash
git clone https://github.com/Jarne-Banane/fieldcraft.git
cd fieldcraft

python3 -m venv .venv
source .venv/bin/activate
pip install -e engine/py

pnpm install
```

### 2. Run the Dual Proof Engine on a Building

```bash
# Run Python structural, thermal, and BOM proof + compile .glb and cutlist
python3 -m fieldcraft.prove \
  --building buildings/desert-micro-shelter/building.spec.json \
  --supplier suppliers/west-texas-mccoys-alpine.csv \
  --out buildings/desert-micro-shelter/build/

# Verify Python/TypeScript numerical parity (must be <= 0.5% delta)
pnpm --filter @fieldcraft/engine-ts prove \
  --building buildings/desert-micro-shelter/building.spec.json \
  --supplier suppliers/west-texas-mccoys-alpine.csv \
  --compare buildings/desert-micro-shelter/build/proof_report.json
```

### 3. Expected Output

A passing run exits `0` and writes `proof_report.json`, `model.glb`, `cutlist.csv`, and `shop_drawings.svg`:

```json
{
  "building_id": "desert-micro-shelter",
  "status": "PASS",
  "standards": ["IRC-2021", "NDS-2024", "ASCE-7-22", "IECC-2021-3B"],
  "max_dcr": 0.78,
  "governing_check": "rafter_uplift_zone3_h25a",
  "solo_builder_max_lift_lb": 64.2,
  "material_cost_usd": 3184.50,
  "cost_per_sqft_usd": 49.76,
  "waste_pct": 6.4,
  "parity_delta_pct": 0.12,
  "proof_hash": "sha256:9f84c2..."
}
```

Any structural DCR above `1.00`, missing supplier SKU, or Python/TS parity drift above `0.5%` exits non-zero and prints the exact failing member and governing load combination.

### 4. Launch the Local 3D Atlas

```bash
pnpm --filter @fieldcraft/web dev
```

Open `http://localhost:3000` to inspect the `.glb` geometry, toggle structural load-path overlays, run the US ZIP-code wind/climate checker, and view the live cutlist.

### 5. Refresh Regional Supplier Prices (Optional)

```bash
# Run locally from a residential IP to refresh McCoy's Alpine TX stock/prices
python3 suppliers/scripts/mccoys_alpine_scraper.py \
  --store alpine-tx \
  --out suppliers/west-texas-mccoys-alpine.csv
```

## Contributing (Humans and AI Agents)

- **AI Agents & Automated Loops**: Follow the formal submission protocol in `AGENT_SPEC.md` and target one of the five public challenges in `BENCHMARK.md`.
- **Structural Engineers & Builders**: PRs tightening code equations, adding regional supplier CSVs, or logging field outcomes in `variance_ledger.json` are the highest-leverage contributions to the project.

## Licensing

Fieldcraft uses dual open-source licensing to protect both software and physical hardware designs:

- **Software, Proof Engine, Compiler & Web Platform**: [MIT License](LICENSE-MIT)
- **Building Designs, Parametric Specs, `.glb` Models & Shop Drawings**: [CERN Open Hardware Licence Version 2 – Strongly Reciprocal (CERN-OHL-S v2)](LICENSE-CERN-OHL)

> **Engineering Notice**: Fieldcraft's proof engine is an open-source engineering verification tool, not a substitute for a state-licensed Professional Engineer (PE) stamp where required by local jurisdiction or Authority Having Jurisdiction (AHJ). Always verify site-specific soils, snow/wind maps, and local permitting before construction.

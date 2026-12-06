# Fieldcraft / Open Building Atlas — Antigravity Master Handoff

Use this bundle to build, upgrade, and deploy **Fieldcraft (`fieldcraft-shelters.netlify.app`)**—the open-source, AI-centric architectural design platform ("Lean for Buildings") built in **Next.js + TypeScript + React Three Fiber**, backed by a dual Python/TypeScript **2021 IRC / NDS 2024 / ASCE 7-22 / 2021 IECC** engineering proof engine, a 3D FEA solver, an Anti-Slop `.glb` geometry & visual-QA pipeline, and live West Texas supplier pricing.

---

## 1. Copy-Paste Prompt for Google Antigravity

Drop the unzipped `fieldcraft_antigravity_master_bundle/` folder into your workspace and paste this prompt directly into Antigravity:

> Read `ANTIGRAVITY_START_HERE.md`, `ANTIGRAVITY_MANIFESTO.md`, `README.md`, and `AGENT_SPEC.md` first.
>
> Your goal is to integrate this entire master bundle cleanly into the live Fieldcraft Next.js + TypeScript + React Three Fiber repository (`fieldcraft-shelters.netlify.app`) and make it production-ready for public launch.
>
> Follow the precedence rules and 5-phase integration plan in `ANTIGRAVITY_START_HERE.md` without skipping steps:
> 1. **Core Platform & Hydration/Mobile Fixes**: Merge `nextjs_app_dropin/`, `nextjs_upgrade_pack/`, `typescript/src/`, `netlify.toml`, and `next.config.mjs`. Fix R3F SSR hydration (`dynamic(..., { ssr: false })`) and mobile viewport/BOM layout.
> 2. **Upgrade to Anti-Slop 3D Viewer + Full 15-Building Catalog**: Use `nextjs_upgrade_pack/components/FieldcraftViewer_AntiSlop.tsx` as the primary 3D viewer baseline (keeping Wireframe, Dollhouse Cutaway, Day/Night, Explode, X-Ray, and click-a-member `MemberProofInspector`). Start with the 7 v4.0-compiled builds in `public/projects/`, then normalize and promote all **8 flagship & Terlingua builds** from `catalog_expansion/` into `public/projects/` (adding `catalog_index.json` entries, Solo-Builder Realism badges, IRC R105.2 permit-exempt filters, and dark-sky / wind-load tags).
> 3. **Utility Pods + Variance Ledger + Details + Laser Kit**: Wire the 3 drop-in off-grid pods in `public/pods/` (`solar-battery-shed-4x8`, `wet-vent-plumbing-wall-5x7`, `rainwater-cistern-pad-2500gal`) with snap-port inspection, mount the pre-populated Cielo Vista `variance_ledger/` (`VarianceLedgerCard`), expose the 8 SVG connection details (`details/`), and add a download card for the 10.5" desktop tipi laser kit (`kits/`).
> 4. **Public Hub, Free SEO Tools & Agent Bounties**: Wire `/agents`, `/leaderboard` (backed by `public/leaderboard.json` + `BENCHMARK.md`), `/tools/span-calculator`, `/tools/cut-list-optimizer`, `/tools/rainwater-calculator`, `ZipCodeValidator`, `StayInPrototypeBanner`, and `EngineeringDisclaimer` on every project page.
> 5. **CI, Automated Proofs & Verification**: Keep both GitHub Actions workflows (`.github/workflows/fieldcraft-proof-ci.yml` and `.github/workflows/anti-slop-qa.yml`), run `python3 -m unittest discover -s tests -v`, run `npm run build` (zero TypeScript or Next.js build errors), and verify every route and `.glb` loads cleanly in the browser before deploying to Netlify.

---

## 2. What Is Inside This Bundle (Unified from All Workstreams)

| Directory / File | Purpose | Source / Version |
| :--- | :--- | :--- |
| `README.md`, `AGENT_SPEC.md`, `BENCHMARK.md`, `LAUNCH_POSTS.md` | Public GitHub repo docs, formal AI-agent PR protocol, 5-tier Architecture Benchmark rubric, and Show HN / X launch posts | Launch Package (Dec 5) |
| `ANTIGRAVITY_MANIFESTO.md`, `DISCLAIMER.md`, `LICENSE-CODE-MIT.txt` | Product vision, physical proof-of-work moat, PE-stamp legal notice, and MIT license | Platform v4.0 |
| `python/fieldcraft_engine/` & `typescript/src/` | Dual-parity 2021 IRC, NDS 2024, ASCE 7-22 (Zones 1/2/3 + lateral shear), 2021 IECC, NumPy 3D Direct-Stiffness FEA solver (`fea_frame.py`), and Solo-Builder Realism engine | Platform v4.0 (15/15 tests pass) |
| `fieldcraft_geom/` & `qa_gate.py` | **Anti-Slop 3D pipeline**: boolean-punched openings, standing-seam roofs, W-beam/HSS profiles, PBR material presets, and zero-GPU 6-angle headless contact sheet + watertight/scale/Y=0 QA gate | Anti-Slop Pipeline (Dec 5) |
| `compiler/`, `optimizer/`, `blueprints/`, `agents/` | Parametric `.glb` + AutoCAD DXF R12 compiler, 106-design Pareto optimizer, `$/bf` & `$/sf` McCoy's arbitrage engine, parametric SVG/PDF jobsite blueprint generator, and PR scorer | Platform v4.0 |
| `nextjs_app_dropin/` & `nextjs_upgrade_pack/` | Next.js App Router pages (`/agents`, `/leaderboard`, `/tools/*`), `FieldcraftViewer_AntiSlop.tsx`, `MemberProofInspector`, `RegionalPriceSwapper`, `ZipCodeValidator`, `SoloBuilderBadges`, `VarianceLedgerCard`, `StayInPrototypeBanner`, `EngineeringDisclaimer`, `netlify.toml` | Platform v4.0 + Anti-Slop R3F Viewer |
| `public/projects/` (7 core builds) | 7 schema-verified v4.0 builds passing all 15 unit tests (`desert-micro-shelter`, `cielo-vista-16x32-cabin`, `mccoys-hack-12x16-dry-cabin`, `two-story-micro-cabin-12x16`, `desert-solar-ramada-carport`, `terlingua-20ft-glass-dormer-tipi`, `two-tier-central-cube-tipi`) | Platform v4.0 |
| `catalog_expansion/` (8 flagship & Terlingua builds) | Ready-to-promote builds with upgraded detailed `.glb` models, BOMs, proofs, and shop drawings: **Rim-Shot 14×44 Cantilever Observatory**, **Fibonacci Spiral Dome v2.0**, **Ocotillo-24 Hyperboloid**, **Terlingua 12×16 Basecamp v3**, **Chihuahuan 12×24 Outpost v2**, **Big Bend 24×32 Hacienda**, **Pueblo Hacienda v2**, and **Terlingua Courtyard Tower** | Flagship & Terlingua Catalog (Dec 4–5) |
| `public/pods/` & `variance_ledger/` | 3 standardized Cielo Vista off-grid utility pods (`solar-battery-shed-4x8`, `wet-vent-plumbing-wall-5x7`, `rainwater-cistern-pad-2500gal`) with `pod.json` snap-port interface coordinates, `.glb` models, West Texas BOMs, JSON schema, and pre-populated AI-vs-Reality Variance Ledger (CSV + MD) | Utility Pods v1 (Dec 5) |
| `details/` & `kits/` | 8 dimensioned SVG weatherproofing/structural connection details + kerf-compensated 10.5" desktop miniature tipi laser-cut kit (`.dxf` + `.svg` + assembly card) | Platform v4.0 |
| `data/` & `scrapers/` | Verified code tables (`irc_2021`, `nds_2024`, `asce_7_22`, `desert_offgrid`, `us_regions`), full **McCoy's Alpine TX** workbook, **West Texas Off-Grid Supply Chain** 4-tab workbook + machine-readable CSV/JSON exports, and `mccoys_alpine_scraper.py` (Playwright local Mac script) | Supply Chain DBs + Scraper |
| `.github/workflows/` & `schemas/` & `tests/` | Dual CI workflows (`fieldcraft-proof-ci.yml` + `anti-slop-qa.yml`), 5 JSON schemas, and 15 passing unit tests | Platform v4.0 + Anti-Slop Pipeline |

---

## 3. Precedence & Conflict-Resolution Rules (Read Before Merging)

When files from earlier iterations overlap, follow these exact rules:

1. **Root Docs**: Use the root `README.md`, `AGENT_SPEC.md`, and `BENCHMARK.md` (already placed at the top level of this bundle). Replace `<org>` placeholders in `README.md` with your live GitHub username/org before pushing.
2. **3D Viewer Component**: Prefer `nextjs_upgrade_pack/components/FieldcraftViewer_AntiSlop.tsx` (supports Wireframe, Dollhouse Cutaway, Day/Night, QA HUD, smooth inertial controls) and fold in the `MemberProofInspector` click-handler and Explode slider from `nextjs_upgrade_pack/components/FieldcraftViewer.tsx`. Always wrap R3F Canvas components in `next/dynamic(..., { ssr: false })`.
3. **3D Geometry Generation**: Use `fieldcraft_geom/` + `qa_gate.py` for all new architectural `.glb` generation and PR gating; keep `compiler/compile_project.py` + `compiler/dxf_svg_exporter.py` for parametric framing BOMs, DXF R12 floor plans, and optimizer sweeps.
4. **Catalog Expansion (`catalog_expansion/` → `public/projects/`)**: The 7 builds in `public/projects/` pass all 15 unit tests out of the box (each includes `project.json`, `proof.json`, `floor_plan.dxf`, and `variance_ledger.json`). When promoting the 8 builds from `catalog_expansion/` into `public/projects/`, normalize their metadata keys (e.g., `design.json` → `project.json`, `structural_proof.json` → `proof.json`), generate or attach `variance_ledger.json` and `floor_plan.dxf` (or scope the v3/v4 test assertions cleanly), and append them to `public/projects/catalog_index.json`.
5. **Utility Pods (`public/pods/`)**: This bundle already uses the newer **Utility Pods v1** (`pod.json` with exact electrical/water/DWV snap-port coordinates, `bom_mccoys_west_tx.csv`, `catalog.json`, and `schemas/pod_interface.schema.json`).
6. **Detailed `.glb` Models**: Inside `catalog_expansion/`, the 6 Terlingua/Rim-Shot flagship builds (`rimshot-cantilever-observatory`, `terlingua-12x16-basecamp`, `chihuahuan-12x24-outpost`, `bigbend-24x32-hacienda`, `bigbend-24x32-pueblo-hacienda`, `terlingua-courtyard-tower`) already have their upgraded detailed `.glb` files set as `model.glb` (with original baseline `.glb` preserved as `model_v1_backup.glb` where applicable).

---

## 4. Phased Build & Verification Checklist for Antigravity

- [ ] **Phase 1 — Repo Setup & Stability**: Copy bundle files into repo, install dependencies, verify `python3 -m unittest discover -s tests -v` passes (15/15 OK out of the box), fix any Next.js SSR/hydration warnings, and confirm mobile layout.
- [ ] **Phase 2 — Unified 15-Building Catalog & Anti-Slop 3D Viewer**: Promote the 8 `catalog_expansion/` builds into `public/projects/` and `catalog_index.json`, and wire `FieldcraftViewer_AntiSlop.tsx` + `MemberProofInspector` + `SoloBuilderBadges` + `EngineeringDisclaimer` on `/projects/[slug]`.
- [ ] **Phase 3 — Utility Pods, Variance Ledger & Kits**: Add `/pods` (or pod-snap panel on project pages) reading `public/pods/catalog.json`, display `variance_ledger/ai_vs_reality_variance_ledger.csv` on the Cielo Vista cabin page, and expose `details/` SVGs + `kits/tipi_10_5in_laser_kit.dxf`.
- [ ] **Phase 4 — Public Hub, SEO Tools & Agent Bounties**: Wire `/agents`, `/leaderboard`, `/tools/span-calculator`, `/tools/cut-list-optimizer`, `/tools/rainwater-calculator`, and `ZipCodeValidator`.
- [ ] **Phase 5 — CI & Production Deploy**: Enable `.github/workflows/fieldcraft-proof-ci.yml` and `.github/workflows/anti-slop-qa.yml`, run `npm run build` cleanly, smoke-test all routes and `.glb` loads, and deploy to `fieldcraft-shelters.netlify.app`.

---

## 5. Local Mac Maintenance Commands

- **Refresh McCoy's Alpine TX live pricing locally** (cloud scraping is blocked; run on Mac):
  ```bash
  pip install playwright && playwright install chromium
  python3 scrapers/mccoys_alpine_scraper.py --discover-all
  ```
- **Run the engineering & schema test suite**:
  ```bash
  python3 -m unittest discover -s tests -v
  ```
- **Run the Anti-Slop 3D visual QA gate on any `.glb`**:
  ```bash
  python3 qa_gate.py public/projects/<slug>/model.glb
  ```

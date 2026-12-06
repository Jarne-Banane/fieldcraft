# Fieldcraft — Standardized Project Bundle Specification (`PROJECTS_SPEC.md`)

> **Spec Version:** `4.1` (Unified Snake-Case Schema)  
> **JSON Schema Authority:** `schemas/project.schema.json`, `schemas/structural_proof.schema.json`, `schemas/variance_ledger.schema.json`  
> **Purpose:** Enable any AI agent, CAD script, or human designer to drop a new off-grid building bundle into `/public/projects/<slug>/` and have it automatically discovered, verified, rendered in 3D, and ranked on `/leaderboard/`.

---

## 1. Repository Configuration & Branding

Central branding and GitHub repository links live in `src/config/site.ts` (`SITE_CONFIG.name`, `githubRepoUrl`, `tagline`, `footerNote`). Edit that single file to point forks or rebrand the entire web application.

---

## 2. Drop-In Folder Structure

Every building project lives in its own self-contained directory under `/public/projects/<slug>/`:

```text
public/
└── projects/
    ├── catalog_index.json              # Master 15-building index (metrics, shell vs turnkey, DCR, class)
    └── <slug>/                         # URL becomes /projects/<slug>/ (lowercase kebab-case)
        ├── project.json                # REQUIRED — snake_case metadata, dimensions, structural_members, metrics
        ├── proof.json                  # REQUIRED — deterministic IRC / NDS / ASCE / IECC verification certificate
        ├── model.glb                   # REQUIRED — binary glTF 2.0 3D model (Y-up, min_y = 0)
        ├── preview.png                 # RECOMMENDED — 800x500 isometric hero render (auto-generated via scripts/render_all_thumbnails.py)
        ├── bom.csv                     # REQUIRED — general-contractor cut list & supplier-grounded cost schedule
        ├── build_guide.md              # REQUIRED — step-by-step assembly checklist, fasteners, and tolerances
        ├── floor_plan.dxf              # RECOMMENDED — AutoCAD R12 DXF perimeter & layout
        ├── variance_ledger.json        # RECOMMENDED — AI predicted vs actual field build log
        ├── shop_drawing.svg            # OPTIONAL — dimensioned architectural shop drawing
        └── photos/                     # OPTIONAL — real field prototype photographs
```

---

## 3. Canonical `project.json` Schema (Snake Case)

All 15 live bundles conform to `schemas/project.schema.json` using **snake_case** field names:

```json
{
  "slug": "desert-micro-shelter",
  "name": "Mojave 8x8 Micro-Shelter (v2.1 McCoy's Value-Engineered)",
  "version": "2.1",
  "status": "built_and_proven",
  "category": "dry_cabin",
  "architecture": "shed",
  "conditioned": true,
  "dark_sky_compliant": true,
  "irc_permit_exempt": true,
  "building_class": "permit_exempt_dry_cabin",
  "dimensions": {
    "footprint_sqft": 64,
    "width_ft": 8,
    "length_ft": 8,
    "peak_height_ft": 12.26,
    "roof_pitch_deg": 14.0,
    "roof_area_sqft": 106.1
  },
  "site_baseline": {
    "region_id": "brewster_county_terlingua_tx",
    "city": "terlingua",
    "elevation_ft": 2894,
    "wind_v_ult_mph": 115,
    "exposure": "C",
    "ground_snow_psf": 10,
    "soil_class": "sedimentary_rock_caliche"
  },
  "structural_members": [
    {
      "id": "floor_joists_8ft",
      "role": "floor_joist",
      "size": "2x8",
      "species": "SYP",
      "grade": "#2",
      "span_ft": 7.75,
      "spacing_in": 24
    }
  ],
  "envelope": {
    "wall_area_sqft": 256,
    "window_area_sqft": 9,
    "wall_r": 14.5,
    "roof_r": 26.0,
    "floor_r": 19.0,
    "window_u": 0.28,
    "window_shgc": 0.25
  },
  "metrics": {
    "shell_cost_usd": 2595.25,
    "shell_per_sqft_usd": 40.55,
    "total_material_cost_usd": 2595.25,
    "cost_per_sqft_usd": 40.55,
    "estimated_build_hours": 35.9
  },
  "realism": {
    "solo_feasible": true,
    "heaviest_single_lift_lb": 48,
    "vehicle_class": "Pickup Bed / Single 8' Utility Trailer",
    "tool_tier": "Circular Saw + Impact Driver + Hand Saw",
    "permit_threshold": "IRC R105.2 Exempt (<=200 sq ft)"
  }
}
```

*(Note: `src/lib/projects.ts` remains backward-compatible with legacy camelCase fields like `title` or `footprintSqFt`, but all new bundles and AI agent PRs must emit canonical snake_case matching `schemas/project.schema.json`.)*

### Allowed Enum Values
- `status`: `"concept"` | `"verified"` | `"in_progress"` | `"built_and_proven"`
- `category`: `"dry_cabin"` | `"off_grid_cabin"` | `"tipi_pyramid"` | `"sculpture"` | `"utility_shed"`
- `building_class`: `"conditioned_dwelling"` | `"permit_exempt_dry_cabin"` | `"shade_utility"`

---

## 4. `proof.json` Schema (`schemas/structural_proof.schema.json`)

Every project ships a machine-checkable proof certificate:
- `overall_status`: `"PASS"` (0 failed, 0 warned), `"WARN"` (0 failed, ≥1 prescriptive warning such as IECC R-value), or `"FAIL"` (any check failed).
- `checks[]`: Array of `{ check_id, category, status, dcr, message, code_ref }`.

---

## 5. `model.glb` Mesh Naming & Coordinate Rules

- **Up axis:** `+Y` up (glTF 2.0 right-handed, `min_y = 0`, centered horizontally on `X = 0, Z = 0`).
- **Layer Prefixes:** Prefix mesh/group names (or set `mesh.userData.layer`) with:
  `foundation_*`, `steel_*`, `framing_*`, `sheathing_*`, `siding_*`, `roofing_*`, `glazing_*`, `solar_*`, `electrical_*`, `plumbing_*`, `interior_*`.
- **Dollhouse Cutaway:** Roof nodes named `roof_assembly` or prefixed with `roofing_` hide automatically in Dollhouse Cutaway mode.
- **Anti-Slop QA Gate:** Every `.glb` must pass `python3 qa_gate.py public/projects/<slug>/model.glb` (watertight manifold edges, zero degenerate/z-fighting faces, grounded `min_y = 0`).

---

## 6. `bom.csv` Schema

Supports both the core v4.0 compiled format and multi-tier Group A/B/C supplier BOMs (always RFC-4180 CSV; quote any field containing commas):

```csv
line_id,layer,sku,supplier,price_source,name,qty,unit,unit_cost_usd,total_cost_usd,weight_lb,field_note
```
*(Legacy `part_id,layer,category,item_name,material,nominal_size,cut_length_in,miter_angles,qty,unit_cost_usd,total_cost_usd,notes` is also parsed seamlessly.)*

- Always separate **Shell (Group A)** from **Turnkey Off-Grid MEP (Groups B/C)** so `shell_per_sqft_usd` stays apples-to-apples across the catalog.

---

## 7. `build_guide.md` Conventions

Standard GitHub Flavored Markdown (`- [ ] ...` task lists render as interactive persistent checklists in the UI; tables render as fastener schedules).

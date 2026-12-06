# Fieldcraft AI-vs-Reality Variance Ledger

**Site Benchmark:** Cielo Vista Ranch (16×32 Off-Grid Cabin, Terlingua, Brewster County, TX)  
**Catalog Version:** `fieldcraft-utility-pods v1.0.0`  
**Last Updated:** 2026-12-05  

Use this ledger to close the loop between AI-generated Fieldcraft plans and real desert jobsite execution. Every verified field delta feeds directly back into `pod.json` clearance offsets, BOM SKUs, and solo-builder realism hours.

## Cielo Vista Ranch Summary Metrics (8 Logged Field Items)

| Metric | AI Predicted | Field Reality | Net Variance |
| :--- | ---: | ---: | ---: |
| Tracked Subsystem Hours | 25.5 hrs | 28.5 hrs | +3.0 hrs (+11.8%) |
| Tracked Subsystem Cost | $6,043.00 | $6,638.42 | $+595.42 (+9.9%) |

## Pre-Populated Cielo Vista Field Lessons

| ID | Pod | Subsystem | AI Predicted Spec | Field Reality & Fix Applied | Hours (Pred → Act) | Cost (Pred → Act) | Status |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| `CVR-001` | `wet-vent-plumbing-wall-5x7` | DWV Venting | Dedicated 2 in toilet dry vent rising through wall to separate roof penetration | **Finding:** Stud-bay congestion with existing PEX and blocking; extra roof penetration adds leak risk **Fix:** Switched to IPC 2021 horizontal wet-venting toilet via 2 in vanity branch (3x3x2 wye + 2 in 45); kitchen 2 in branch kept most downstream before septic | 4.5 → 3.0 (-1.5) | $115.00 → $72.00 (-43.00) | Verified in Field |
| `CVR-002` | `wet-vent-plumbing-wall-5x7` | Floor Penetration / Framing | Vanity 2-1/2 in floor hole centered on wall centerline | **Finding:** Wall centerline collided with inner 2x10 of perimeter sandwich beam **Fix:** Shifted 2-1/2 in vanity floor hole inside vanity cabinet footprint cleanly past inner 2x10; dry-fit high 2 in crawlspace run to 3 in main | 1.0 → 2.0 (+1.0) | $0.00 → $0.00 (0.00) | Verified in Field |
| `CVR-003` | `wet-vent-plumbing-wall-5x7` | Vanity Stack Rough-In | Standard 2x1-1/2x1-1/2 sanitary tee centered in stud bay | **Finding:** Existing PEX supply lines and horizontal stud-bay blocking obstructed standard tee alignment **Fix:** Used 2x2x2 sanitary tee + 2-in-to-1-1/2-in reducer bushing to dodge PEX/blocking, tying into single 3 in shared roof boot | 1.5 → 2.5 (+1.0) | $18.00 → $24.50 (+6.50) | Verified in Field |
| `CVR-004` | `wet-vent-plumbing-wall-5x7` | Kitchen Drain Penetration | Kitchen 2-1/2 in floor hole aligned 2 in off back wall | **Finding:** 1/2 in test pilot hole clipped the inset foundation girder beam below subfloor **Fix:** Shifted kitchen penetration ~2-3 in further into base cabinet (or offset) to clear inset girder before jigsawing 2-1/2 in hole | 0.5 → 1.5 (+1.0) | $0.00 → $0.00 (0.00) | In Progress (Pilot Checked) |
| `CVR-005` | `wet-vent-plumbing-wall-5x7` | Graywater Diversion | Full bathroom + laundry dual-drain graywater manifold | **Finding:** Excessive under-floor complexity for initial STR launch; septic already installed (Dig Terlingua 1,000-gal) **Fix:** Scoped to shower-only graywater: left 14-18 in accessible straight section on 2 in tub/shower drain for future 3-way diverter to west mulch basin (2 jujube + desert willow) | 4.0 → 1.5 (-2.5) | $240.00 → $64.00 (-176.00) | Verified in Field |
| `CVR-006` | `wet-vent-plumbing-wall-5x7` | Bathtub & Trim SKUs | Generic 60x30 alcove tub + standard brass rough-in valve | **Finding:** Exact delivered SKUs needed to lock drain-box and valve-depth clearances before closing wet wall **Fix:** Locked catalog to delivered SKUs: Sterling 71171120-0 right-drain Vikrell tub + Moen 90530 waste/overflow + Moen 82910 Posi-Temp valve | 2.0 → 2.0 (0.0) | $820.00 → $857.92 (+37.92) | Delivered On Site |
| `CVR-007` | `solar-battery-shed-4x8` | Inverter & Battery Spec | Dual PowMr FU12-248P (24 kW) budget split-phase inverters | **Finding:** Audit caught unverified UL 1741 listing, no automatic slave-sleep for 1-8 kW loads (high idle draw), and short warranty **Fix:** Pivoted to UL 1741-certified 16 kW hybrid (SunGoldPower Freedom Pro 16K-48 / EG4 FlexBOSS21 V2 class) + Eco-Worthy 51.2V 100Ah server rack LiFePO4 | 6.0 → 8.0 (+2.0) | $2,400.00 → $2,699.00 (+299.00) | Spec Locked (Pending Order) |
| `CVR-008` | `rainwater-cistern-pad-2500gal` | Cistern Tank & Pad | Generic 2,500-gal tank on 8x8 ft gravel pad | **Finding:** Delivered Enduraplas TLV02500 measures 90 in dia x 113 in H (~22,351 lb full); 8x8 pad leaves only 3 in edge margin against desert washout **Fix:** Upsized pad to 10x12 ft compacted caliche inside 4x6 PT timber border + integrated insulated pump/filter/UV skid zone | 6.0 → 8.0 (+2.0) | $2,450.00 → $2,921.00 (+471.00) | Tank Delivered / Pad Scoped |

## Builder Field-Log Template (Append New Entries)

Log every framing conflict, SKU substitution, freight surcharge, or inspection adjustment in `ai_vs_reality_variance_ledger.csv` (or copy the rows below) and submit a PR to update the pod catalog:

| ID | Date | Site / Shelter | Pod ID | Subsystem | AI Predicted | Field Reality & Fix | Pred Hrs | Act Hrs | Pred $ | Act $ | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| `BLD-009` | YYYY-MM-DD | [Shelter] | `solar-battery-shed-4x8` | [Subsystem] | [Predicted] | [Reality & Fix] | | | | | Open |
| `BLD-010` | YYYY-MM-DD | [Shelter] | `wet-vent-plumbing-wall-5x7` | [Subsystem] | [Predicted] | [Reality & Fix] | | | | | Open |
| `BLD-011` | YYYY-MM-DD | [Shelter] | `rainwater-cistern-pad-2500gal` | [Subsystem] | [Predicted] | [Reality & Fix] | | | | | Open |
| `BLD-012` | YYYY-MM-DD | [Shelter] | [Pod ID] | [Subsystem] | [Predicted] | [Reality & Fix] | | | | | Open |

## Fieldcraft Catalog Patch Protocol

1. **Pilot Before Jigsawing:** Always drill a 1/2-in pilot hole inside cabinet footprints and verify beam/girder clearance from the crawlspace before cutting 2-1/2 in or 3-1/2 in DWV penetrations.
2. **Verify Listing Before Purchase:** Reject non-UL-1741 inverters regardless of upfront cost savings; record idle self-consumption and slave-sleep behavior in the ledger.
3. **Lock Delivered SKUs:** Update `bom_mccoys_west_tx.csv` with actual delivered SKUs and West Texas freight surcharges so downstream builders get realistic landed totals.

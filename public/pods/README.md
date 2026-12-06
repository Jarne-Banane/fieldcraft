# Fieldcraft Utility Pod Catalog Bundle (v1.0.0)

Standardized, drop-in off-grid infrastructure pods field-tested at **Cielo Vista Ranch (Terlingua, TX)** and engineered to snap onto any Fieldcraft shelter (`12x16 Basecamp` or `16x32 Cabin`).

## Included Utility Pods

| Pod ID | Footprint | Key Equipment | West TX BOM | Solo-Builder Time |
| :--- | :--- | :--- | ---: | ---: |
| `solar-battery-shed-4x8` | 4×8 ft | 16 kW UL 1741 Inverter + 30.72 kWh (6×5.12 kWh) LiFePO4 Rack | $8,869.43 | 32.0 hrs |
| `wet-vent-plumbing-wall-5x7` | 5×7 ft | IPC Horizontal Wet-Vent + Sterling `71171120-0` + Shower Graywater Prep | $1,552.61 | 24.0 hrs |
| `rainwater-cistern-pad-2500gal` | 10×12 ft | Enduraplas `TLV02500` 2,500-Gal Tank + Freeze-Protected Pump/Filter/UV Skid | $4,710.00 | 23.0 hrs |
| **Combined 3-Pod Package** | — | **Complete Off-Grid Power, Plumbing & Water Core** | **$15,132.04** | **79.0 hrs** |

## Coordinate & Snap-Port Protocol

- **`.glb` models:** glTF 2.0 binary, right-handed Y-up, units in **meters** (`1 ft = 0.3048 m`), origin `(0, 0, 0)` at ground-plane center of each pod footprint.
- **`pod.json`:** Defines exact `snap_anchors` for `terlingua-12x16-basecamp` and `cielo-vista-16x32-cabin` plus `utility_ports` (`local_xyz_ft`) for automated electrical, potable water, DWV, rainwater, and graywater routing.
- **Variance Ledger:** Pre-populated in `variance_ledger/` with 8 real Cielo Vista field lessons and blank rows for downstream builders.

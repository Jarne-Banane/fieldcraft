"""Fieldcraft 'Lean Loop' Multi-Objective Pareto Optimizer (v2.1 — with auto rim-joist splicing)."""
import json
import math
import sys
from pathlib import Path

V2_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(V2_ROOT))
sys.path.insert(0, str(V2_ROOT / "python"))

from fieldcraft_engine import check_floor_joist, check_rafter, optimize_1d_cuts
from compiler.mccoys_pricing import MCCOY_ALPINE_LUMBER, MCCOY_ALPINE_MATERIALS


def _splice_in(length_in: float) -> list:
    if length_in <= 240.0:
        return [length_in]
    n = math.ceil(length_in / 192.0)
    return [round(length_in / n, 2)] * n


def run_pareto_sweep(footprints=((8, 8), (10, 12), (12, 16), (16, 24), (16, 32))):
    results = []
    for W, L in footprints:
        area = W * L
        for arch in ("shed", "gable"):
            for spacing in (16, 24):
                for j_sz in ("2x6", "2x8", "2x10"):
                    for r_sz in ("2x6", "2x8", "2x10"):
                        j_span = (W / 2.0 - 0.25) if W >= 16 else (W - 0.25)
                        r_span = (W / 2.0) if arch == "gable" else float(W)
                        j_chk = check_floor_joist("SYP", "#2", j_sz, spacing, j_span, 40, 10)
                        r_chk = check_rafter("SYP", "#2", r_sz, spacing, r_span, True)
                        if j_chk["status"] != "PASS" or r_chk["status"] != "PASS":
                            continue

                        max_dcr = max(j_chk["dcr"], r_chk["dcr"])
                        n_j = int(L / (spacing / 12.0)) + 1
                        n_r = (int(L / (spacing / 12.0)) + 1) * (2 if arch == "gable" else 1)

                        # Auto-splice rim joists & rafters if > 20 ft
                        j_cuts = [{"label": "Joist", "length_in": j_span * 12, "qty": n_j}]
                        for seg in _splice_in(L * 12.0):
                            j_cuts.append({"label": "Rim", "length_in": seg, "qty": 2})
                        if W >= 16:
                            for seg in _splice_in(L * 12.0):
                                j_cuts.append({"label": "Center Girder", "length_in": seg, "qty": 3})

                        r_cuts = [{"label": "Rafter", "length_in": seg, "qty": n_r} for seg in _splice_in((r_span + 1.0) * 12.0)]
                        j_opt = optimize_1d_cuts(j_cuts, MCCOY_ALPINE_LUMBER[j_sz], 0.125, j_sz, "SYP")
                        r_opt = optimize_1d_cuts(r_cuts, MCCOY_ALPINE_LUMBER[r_sz], 0.125, r_sz, "SYP")
                        if "error" in j_opt or "error" in r_opt:
                            continue

                        perim = 2 * (W + L)
                        wall_sf = perim * 8.0
                        roof_sf = (W + 2.0) * (L + 2.0) * 1.05
                        shell_cost = (
                            (area / 32.0) * 1.1 * MCCOY_ALPINE_MATERIALS["subfloor_23_32_tg"]["price_usd"]
                            + ((wall_sf + roof_sf) / 32.0) * 1.1 * MCCOY_ALPINE_MATERIALS["osb_7_16_radiant"]["price_usd"]
                            + (wall_sf / 32.0) * 1.1 * MCCOY_ALPINE_MATERIALS["siding_cempanel"]["price_usd"]
                            + (roof_sf / 60.0) * 1.12 * MCCOY_ALPINE_MATERIALS["roof_26ga_rpanel_20ft"]["price_usd"]
                            + (perim / (spacing / 12.0) + 12) * 3.49
                            + 850.0  # piers, ties, weatherproofing, door/window baseline
                        )
                        total_cost = round(j_opt["total_cost_usd"] + r_opt["total_cost_usd"] + shell_cost, 2)
                        results.append({
                            "id": f"{W}x{L}-{arch}-{spacing}oc-{j_sz}j-{r_sz}r",
                            "footprint": f"{W}x{L}", "area_sqft": area, "arch": arch, "spacing_in": spacing,
                            "joist_size": j_sz, "rafter_size": r_sz, "max_dcr": round(max_dcr, 3),
                            "total_cost_usd": total_cost, "cost_per_sqft_usd": round(total_cost / area, 2),
                            "lumber_waste_pct": round((j_opt["waste_pct"] + r_opt["waste_pct"]) / 2.0, 2),
                            "joist_stock_deal": j_opt["shopping_list"][0]["sku"],
                            "rafter_stock_deal": r_opt["shopping_list"][0]["sku"],
                        })

    by_fp = {}
    for r in results:
        by_fp.setdefault(r["footprint"], []).append(r)

    pareto_summary = {}
    for fp, rows in by_fp.items():
        rows.sort(key=lambda x: (x["cost_per_sqft_usd"], x["max_dcr"]))
        frontier, best_dcr = [], 999.0
        for r in rows:
            if r["max_dcr"] < best_dcr - 0.01:
                frontier.append(r)
                best_dcr = r["max_dcr"]
        comfortable = [r for r in rows if r["max_dcr"] <= 0.85]
        pareto_summary[fp] = {
            "evaluated_valid_designs": len(rows),
            "cheapest_valid": rows[0],
            "cheapest_comfortable_dcr85": comfortable[0] if comfortable else rows[0],
            "strongest_valid": min(rows, key=lambda x: (x["max_dcr"], x["cost_per_sqft_usd"])),
            "pareto_frontier": frontier,
        }
    return {"total_valid_designs": len(results), "by_footprint": pareto_summary, "all_valid": results}


if __name__ == "__main__":
    out = run_pareto_sweep()
    (V2_ROOT / "optimizer/pareto_results.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"Evaluated {out['total_valid_designs']} valid designs across {list(out['by_footprint'].keys())}:")
    for fp, info in out["by_footprint"].items():
        c = info["cheapest_comfortable_dcr85"]
        print(f"  {fp} ({c['area_sqft']} sf): Best <=0.85 DCR = {c['id']} @ ${c['total_cost_usd']:,.2f} (${c['cost_per_sqft_usd']}/sf, DCR={c['max_dcr']})")

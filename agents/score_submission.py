"""Fieldcraft 6-Axis Benchmark Scorer & Leaderboard Generator."""
import json
import sys
from pathlib import Path

V3 = Path(__file__).resolve().parents[1]


def score_project(pdir: Path) -> dict:
    proj = json.loads((pdir / "project.json").read_text())
    proof = json.loads((pdir / "proof.json").read_text())
    m = proj["metrics"]
    dcrs = [c["dcr"] for c in proof["checks"] if c["dcr"] is not None]
    max_dcr = max(dcrs) if dcrs else 0.0
    passed = proof["summary"]["failed"] == 0 and max_dcr <= 0.90
    # Composite Fieldcraft Efficiency Score (higher is better, 0-100)
    cost_score = max(0.0, min(40.0, (45.0 - m["cost_per_sqft_usd"]) * 1.1))
    margin_score = max(0.0, min(25.0, (1.0 - max_dcr) * 50.0))
    waste_score = max(0.0, min(20.0, (25.0 - m["lumber_waste_pct"]) * 0.9))
    solo_bonus = 15.0 if proj.get("realism", {}).get("solo_feasible") else 8.0
    total_score = round(cost_score + margin_score + waste_score + solo_bonus, 1) if passed else 0.0
    return {
        "slug": proj["slug"], "name": proj["name"], "footprint_sqft": proj["dimensions"]["footprint_sqft"],
        "cost_usd": m["total_material_cost_usd"], "cost_per_sqft": m["cost_per_sqft_usd"],
        "max_dcr": round(max_dcr, 3), "waste_pct": m["lumber_waste_pct"],
        "trailer_trips": m["trailer_trips_7k_gvwr"], "passed_all_gates": passed, "score_100": total_score,
    }


def main():
    if "--all" in sys.argv:
        rows = [score_project(d) for d in sorted((V3 / "public/projects").iterdir()) if d.is_dir()]
        rows.sort(key=lambda r: -r["score_100"])
        if "--markdown" in sys.argv:
            print("### Fieldcraft Lean-for-Buildings CI Proof Scorecard\n")
            print("| Project | Area | $/sq ft | Max DCR | Waste | Gates | Score |")
            print("| :--- | :---: | :---: | :---: | :---: | :---: | :---: |")
            for r in rows:
                print(f"| `{r['slug']}` | {r['footprint_sqft']} sf | ${r['cost_per_sqft']:.2f} | {r['max_dcr']} | {r['waste_pct']}% | {'PASS' if r['passed_all_gates'] else 'FAIL'} | **{r['score_100']}** |")
        else:
            bounties = [
                {"id": "bounty-12x16-sub14", "title": "Sub-$14/sf 12×16 Desert Dry Cabin (115 mph, DCR ≤ 0.85)", "current_best": "$14.71/sf (Pareto shell)", "status": "OPEN"},
                {"id": "bounty-tipi-solo", "title": "1-Person Raisable 20-ft Insulated Tipi (Zero Crane/Gin Pole)", "current_best": "2-Person Gin Pole", "status": "OPEN"},
                {"id": "bounty-disaster-1500", "title": "Sub-$1,500 Rapid-Deploy 8×8 Flat-Pack Relief Shelter (1-Day Build)", "current_best": "$1,740 (Pareto shell)", "status": "OPEN"},
            ]
            lb = {"generated_by": "Fieldcraft v3.0 Scorer", "entries": rows, "open_bounties": bounties}
            (V3 / "public/leaderboard.json").write_text(json.dumps(lb, indent=2), encoding="utf-8")
            print(f"Generated public/leaderboard.json with {len(rows)} ranked builds & {len(bounties)} open bounties.")
    elif len(sys.argv) >= 2:
        print(json.dumps(score_project(Path(sys.argv[1])), indent=2))


if __name__ == "__main__":
    main()

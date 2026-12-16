"""Read-only score report using the same rules as the catalog publisher."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.upgrade_catalog_and_leaderboard import (
    score_building, classify_building, compute_shell_and_turnkey, validate_report
)


def score_project(pdir: Path) -> dict:
    project = json.loads((pdir / "project.json").read_text())
    proof = json.loads((pdir / "proof.json").read_text())
    status = validate_report(proof)
    metrics = project["metrics"]
    peak = max((c["dcr"] for c in proof["checks"] if c.get("dcr") is not None), default=None)
    peak = round(peak, 3) if peak is not None else None
    cost, listed = compute_shell_and_turnkey(pdir, project)
    area = project["dimensions"]["footprint_sqft"]
    unit = round(cost / area, 2)
    group, _ = classify_building(project["slug"], project)
    waste = metrics.get("lumber_waste_pct", 5.0)
    score = score_building(unit, peak, waste, status, proof["summary"]["failed"], group,
                           bool(project.get("realism", {}).get("solo_feasible")))
    return dict(slug=project["slug"], name=project["name"], footprint_sqft=area,
                cost_usd=cost, cost_per_sqft=unit, max_dcr=peak, waste_pct=waste,
                trailer_trips=metrics.get("trailer_trips_7k_gvwr"), proof_status=status,
                passed_all_gates=status == "PASS", score_100=score)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--all", action="store_true")
    group.add_argument("directory", type=Path, nargs="?")
    parser.add_argument("--markdown", action="store_true")
    args = parser.parse_args()
    dirs = sorted(f.parent for f in (ROOT / "public/projects").glob("*/project.json")) if args.all else [args.directory]
    rows = [score_project(d) for d in dirs]
    rows.sort(key=lambda r: (not r["passed_all_gates"], -r["score_100"], r["cost_per_sqft"]))
    if not args.markdown:
        print(json.dumps(rows if args.all else rows[0], indent=2))
        return
    print("### Fieldcraft saved calculation reports\n")
    print("| Design | Shell per square foot | Peak demand/capacity | Checks | Score |")
    print("| --- | ---: | ---: | --- | ---: |")
    for r in rows:
        score = r["score_100"] if r["passed_all_gates"] else "Unranked"
        print(f"| `{r['slug']}` | ${r['cost_per_sqft']:.2f} | {r['max_dcr']} | {r['proof_status']} | {score} |")


if __name__ == "__main__":
    main()

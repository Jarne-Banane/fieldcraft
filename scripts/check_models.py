"""Regenerate the public release model inventory without changing any geometry."""
import json
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from qa_gate import run_geometric_checks
from scripts.render_all_thumbnails import load_transformed_primitives


def inventory():
    rows = {}
    for group in ["projects", "pods"]:
        for path in sorted((ROOT / "public" / group).glob("*/model.glb")):
            slug = path.parent.name
            report = run_geometric_checks(load_transformed_primitives(path, center=False))
            report.pop("nodes")
            report["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
            rows[slug] = report
            failures = [k + " " + v["detail"] for k, v in report["checks"].items() if not v["pass"]]
            print(slug, " / ".join(failures) or "OK")
    return rows


if __name__ == "__main__":
    target = ROOT / "public/model-review.json"
    output = json.dumps(inventory(), indent=2) + "\n"
    if "--check" in sys.argv:
        if target.read_text() != output:
            sys.exit("Stale model inventory. Run python scripts/check_models.py and review changes.")
    else:
        target.write_text(output)

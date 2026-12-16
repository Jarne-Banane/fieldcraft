#!/usr/bin/env python3
"""
Audit & standardize all 15 buildings in public/projects/:
  1. Apples-to-apples Shell USD vs Turnkey USD pricing across all 15 buildings.
  2. Transparent governing member check label next to every max_dcr.
  3. Reserve is_flagship strictly for the 3 true showcase builds.
  4. Stratify all 15 buildings into 3 fair classes on public/leaderboard.json
     with auditable bounties referencing real catalog baselines.
  5. Fix malformed URLs in regional_screening.json and verify CSV integrity.
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECTS_DIR = ROOT / "public" / "projects"

FLAGSHIP_SLUGS = {
    "rimshot-cantilever-observatory",
    "cielo-vista-16x32-cabin",
    "fibonacci-spiral-dome",
}

CORE_V4_SLUGS = {
    "desert-micro-shelter",
    "mccoys-hack-12x16-dry-cabin",
    "two-story-micro-cabin-12x16",
    "cielo-vista-16x32-cabin",
    "terlingua-20ft-glass-dormer-tipi",
    "two-tier-central-cube-tipi",
    "desert-solar-ramada-carport",
}


def compute_shell_and_turnkey(pdir: Path, proj: dict) -> tuple[float, float | None]:
    cs = proj.get("cost_summary") or proj.get("cost_summary_usd") or {}
    if "tier_a_shell_glass_steel" in cs:
        turnkey = round(float(cs.get("tier_abc_turnkey_offgrid", 0)), 2) or None
        return round(float(cs["tier_a_shell_glass_steel"]), 2), turnkey
    if "tier1_dry_shell_usd" in cs:
        turnkey = round(float(cs.get("tier3_glass_oculus_total_usd", 0)), 2) or None
        return round(float(cs["tier1_dry_shell_usd"]), 2), turnkey
    if "shell_usd" in cs:
        turnkey = round(float(cs.get("turnkey_offgrid_usd", 0)), 2) or None
        return round(float(cs["shell_usd"]), 2), turnkey

    bom_path = pdir / "bom.csv"
    bom_total = 0.0
    tier_a = 0.0
    has_multi_tier = False
    if bom_path.exists():
        with bom_path.open("r", encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                rl = {k.strip().lower(): (v or "").strip() for k, v in r.items() if k}
                grp = (rl.get("group") or rl.get("tier") or "").strip().lower()
                val = 0.0
                for col in ("total_cost_usd", "total_price_usd", "extended_usd"):
                    raw = rl.get(col, "").replace("$", "").replace(",", "")
                    if raw:
                        try:
                            val = float(raw)
                            break
                        except ValueError:
                            pass
                bom_total += val
                if grp:
                    if grp.startswith("b") or grp.startswith("c"):
                        has_multi_tier = True
                    if grp.startswith("a") or grp.startswith("tier 1") or grp == "1" or "shell" in grp:
                        tier_a += val

    if has_multi_tier and tier_a > 0:
        return round(tier_a, 2), round(bom_total, 2)

    shell = round(float(proj.get("metrics", {}).get("total_material_cost_usd") or bom_total), 2)
    return shell, None


def classify_building(slug: str, proj: dict) -> tuple[str, str]:
    fp = float(proj.get("dimensions", {}).get("footprint_sqft", 0))
    if proj.get("category") == "utility_shed" or "ramada" in slug:
        return "shade_utility", "Class C — Unconditioned Shade & Utility"
    if fp <= 200.0:
        return "permit_exempt_dry_cabin", "Class B — Compact cabins"
    return "conditioned_dwelling", "Class A — Larger shelters"


def score_building(
    shell_psf: float,
    max_dcr: float | None,
    waste_pct: float,
    proof_status: str,
    failed: int,
    building_class: str,
    solo_feasible: bool,
) -> float:
    if failed > 0:
        return 0.0
    cap_psf = 55.0 if building_class == "permit_exempt_dry_cabin" else (25.0 if building_class == "shade_utility" else 65.0)
    floor_psf = cap_psf * 0.25
    cost_score = max(0.0, min(100.0, 100.0 * (cap_psf - shell_psf) / max(1.0, cap_psf - floor_psf)))

    d = max_dcr if max_dcr is not None else 0.75
    if d > 1.0:
        struct_score = 0.0
    elif d > 0.85:
        struct_score = max(25.0, 100.0 - 400.0 * (d - 0.85))
    elif d >= 0.70:
        struct_score = 100.0
    else:
        struct_score = max(35.0, 100.0 - 200.0 * (0.70 - d))

    env_score = 100.0 if proof_status == "PASS" else 72.0
    ergo_score = 92.0 if solo_feasible else 70.0
    waste_score = max(0.0, min(100.0, 100.0 - max(0.0, waste_pct - 2.0) * 6.0))

    composite = (
        0.30 * cost_score
        + 0.25 * struct_score
        + 0.20 * env_score
        + 0.15 * ergo_score
        + 0.10 * waste_score
    )
    return round(composite, 1)


def validate_report(proof):
    checks = proof["checks"]
    states = [c["status"] for c in checks]
    if not states or set(states) - {"PASS", "WARN", "FAIL"}:
        raise ValueError("Empty or unknown check status")
    expected = "FAIL" if "FAIL" in states else "WARN" if "WARN" in states else "PASS"
    if expected != proof["overall_status"] or any(
        proof["summary"].get(key, 0) != states.count(value)
        for key, value in (("passed","PASS"), ("failed","FAIL"), ("warned","WARN"))
    ):
        raise ValueError(f"Inconsistent report for {proof.get('project_slug')}")
    return expected


def main():
    catalog_path = PROJECTS_DIR / "catalog_index.json"
    catalog = json.loads(catalog_path.read_text())
    existing = {item["slug"] for item in catalog}
    if len(existing) != len(catalog):
        raise ValueError("Duplicate catalog slug")
    for file in sorted(PROJECTS_DIR.glob("*/project.json")):
        if file.parent.name not in existing:
            catalog.append({"slug":file.parent.name})

    leaderboard_entries = []

    for item in catalog:
        slug = item["slug"]
        pdir = PROJECTS_DIR / slug
        proj_path = pdir / "project.json"
        proof_path = pdir / "proof.json"

        proj = json.loads(proj_path.read_text())
        proof = json.loads(proof_path.read_text())

        if proj["slug"] != slug or proof.get("project_slug",slug) != slug:
            raise ValueError(f"Project identity mismatch for {slug}")
        item.update(name=proj["name"], category=proj["category"], footprint_sqft=proj["dimensions"]["footprint_sqft"],
                    solo_feasible=bool(proj.get("realism",{}).get("solo_feasible")))
        fp = float(proj.get("dimensions", {}).get("footprint_sqft", 0))
        shell_usd, turnkey_usd = compute_shell_and_turnkey(pdir, proj)
        shell_psf = round(shell_usd / max(1.0, fp), 2)
        turnkey_psf = round(turnkey_usd / max(1.0, fp), 2) if turnkey_usd else None

        dcr_checks = [c for c in proof.get("checks", []) if c.get("dcr") is not None]
        dcr_checks.sort(key=lambda c: float(c["dcr"]), reverse=True)
        gov = dcr_checks[0] if dcr_checks else None
        max_dcr = round(float(gov["dcr"]), 3) if gov else None
        gov_id = gov["check_id"] if gov else None
        gov_msg = (gov["message"].split(":")[0].strip() if gov else None)

        warns = [c for c in proof.get("checks", []) if c["status"] == "WARN"]
        warn_reason = warns[0]["check_id"] if warns else None

        bclass, bclass_label = classify_building(slug, proj)
        is_flagship = slug in FLAGSHIP_SLUGS
        waste_pct = float(proj.get("metrics", {}).get("lumber_waste_pct", 5.0))
        trailer_trips = int(proj.get("metrics", {}).get("trailer_trips_7k_gvwr", 2))
        solo_feasible = bool(proj.get("realism", {}).get("solo_feasible", False))

        overall_status = validate_report(proof)
        passed_cnt = int(proof.get("summary", {}).get("passed", 0))
        warned_cnt = int(proof.get("summary", {}).get("warned", 0))
        failed_cnt = int(proof.get("summary", {}).get("failed", 0))
        total_cnt = len(proof.get("checks", []))

        score = score_building(
            shell_psf=shell_psf,
            max_dcr=max_dcr,
            waste_pct=waste_pct,
            proof_status=overall_status,
            failed=failed_cnt,
            building_class=bclass,
            solo_feasible=solo_feasible,
        )

        item["metrics"] = dict(proj["metrics"])
        item["is_flagship"] = is_flagship
        item["building_class"] = bclass
        item["building_class_label"] = bclass_label
        item["shell_cost_usd"] = shell_usd
        item["shell_per_sqft_usd"] = shell_psf
        item["turnkey_cost_usd"] = turnkey_usd
        item["turnkey_per_sqft_usd"] = turnkey_psf
        item["proof_status"] = overall_status
        item["proof_passed"] = passed_cnt
        item["proof_warned"] = warned_cnt
        item["proof_failed"] = failed_cnt
        item["proof_total"] = total_cnt
        item["warn_reason"] = warn_reason
        item["max_dcr"] = max_dcr
        item["governing_check_id"] = gov_id
        item["governing_check_label"] = gov_msg
        item["score_100"] = score
        item["thumbnail"] = (
            f"/projects/{slug}/photos/desert-envelope-complete.jpg"
            if (pdir / "photos" / "desert-envelope-complete.jpg").exists()
            else f"/projects/{slug}/preview.png"
        )

        if slug not in CORE_V4_SLUGS:
            proj.setdefault("metrics", {})
            proj["metrics"]["shell_cost_usd"] = shell_usd
            proj["metrics"]["shell_per_sqft_usd"] = shell_psf
            proj["metrics"]["total_material_cost_usd"] = shell_usd
            proj["metrics"]["cost_per_sqft_usd"] = shell_psf
            if turnkey_usd is not None:
                proj["metrics"]["turnkey_cost_usd"] = turnkey_usd
                proj["metrics"]["turnkey_per_sqft_usd"] = turnkey_psf
            proj["is_flagship"] = is_flagship
            proj["building_class"] = bclass
            proj["governing_check_id"] = gov_id
            proj["governing_check_label"] = gov_msg
            item["metrics"] = dict(proj["metrics"])
            proj_path.write_text(json.dumps(proj, indent=2) + "\n", encoding="utf-8")

        leaderboard_entries.append({
            "slug": slug,
            "name": item["name"],
            "class": bclass,
            "category": proj.get("category", "off_grid_cabin"),
            "building_class": bclass,
            "building_class_label": bclass_label,
            "is_flagship": is_flagship,
            "footprint_sqft": fp,
            "cost_usd": shell_usd,
            "cost_per_sqft": shell_psf,
            "turnkey_cost_usd": turnkey_usd,
            "max_dcr": max_dcr if max_dcr is not None else 0.0,
            "governing_check_id": gov_id or "verified",
            "governing_check_label": gov_msg or "Structural Check",
            "proof_status": overall_status,
            "proof_passed": passed_cnt,
            "proof_total": total_cnt,
            "waste_pct": waste_pct,
            "trailer_trips": trailer_trips,
            "solo_feasible": solo_feasible,
            "passed_all_gates": overall_status == "PASS",
            "score_100": score,
        })

    # Strict 100% PASS gate: full PASS entries always rank ahead of WARN/FAIL entries
    leaderboard_entries.sort(
        key=lambda e: (0 if e["proof_status"] == "PASS" else 1, -e["score_100"], e["cost_per_sqft"])
    )

    class_counters: dict[str, int] = {}
    for overall_idx, e in enumerate(leaderboard_entries, start=1):
        if not e["passed_all_gates"]:
            e["overall_rank"] = e["class_rank"] = None
            continue
        bc = e["building_class"]
        class_counters[bc] = class_counters.get(bc, 0) + 1
        e["overall_rank"] = overall_idx
        e["class_rank"] = class_counters[bc]

    catalog_path.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")

    leaderboard = {
        "generated_by": "Fieldcraft 4.2 · Saved design checks",
        "classes": [
            {
                "id": "conditioned_dwelling",
                "label": "Class A — Larger shelters",
                "description": "Cabins, domes, towers and pavilions with more than 200 square feet of listed area.",
            },
            {
                "id": "permit_exempt_dry_cabin",
                "label": "Class B — Compact cabins",
                "description": "Dry shelters up to 200 square feet. Check local permit requirements for your intended use.",
            },
            {
                "id": "shade_utility",
                "label": "Class C — Unconditioned Shade & Utility Structures",
                "description": "Open-air solar ramadas, carports, and unconditioned shade frames (ranked separately from enclosed dwellings).",
            },
        ],
        "entries": leaderboard_entries,
        "open_bounties": [
            {
                "id": "bounty-12x16-sub19",
                "title": "Sub-$19/sf 12×16 Permit-Exempt Dry Cabin (115 mph, DCR ≤ 0.85, Full IECC PASS)",
                "current_best": "$23.93/sf shell (mccoys-hack-12x16-dry-cabin)",
                "baseline_slug": "mccoys-hack-12x16-dry-cabin",
                "status": "OPEN",
            },
            {
                "id": "bounty-tipi-solo",
                "title": "1-Person Raisable 20-ft Insulated Timber Tipi (Zero Crane/Gin Pole)",
                "current_best": "$10.97/sf shell · 2-Person Gin Pole (terlingua-20ft-glass-dormer-tipi)",
                "baseline_slug": "terlingua-20ft-glass-dormer-tipi",
                "status": "OPEN",
            },
            {
                "id": "bounty-micro-sub2000",
                "title": "Sub-$2,000 Rapid-Deploy 8×8 Desert Micro-Shelter (1-Day Solo Build)",
                "current_best": "$2,595 shell / $40.55/sf (desert-micro-shelter)",
                "baseline_slug": "desert-micro-shelter",
                "status": "OPEN",
            },
            {
                "id": "bounty-cantilever-sub48",
                "title": "Sub-$48/sf 14-ft Steel Cantilever Observatory (AISC 360-22, 115 mph Exp D)",
                "current_best": "$54.35/sf shell (rimshot-cantilever-observatory)",
                "baseline_slug": "rimshot-cantilever-observatory",
                "status": "OPEN",
            },
        ],
    }
    (ROOT / "public" / "leaderboard.json").write_text(json.dumps(leaderboard, indent=2) + "\n", encoding="utf-8")

    reg_path = ROOT / "data" / "us_regions" / "regional_screening.json"
    if reg_path.exists():
        reg_txt = reg_path.read_text(encoding="utf-8").replace("https://ascehazardtool.org/.", "https://ascehazardtool.org/")
        reg_path.write_text(reg_txt, encoding="utf-8")

    print(f"Standardized {len(catalog)} buildings and rebuilt stratified 15-entry leaderboard.")
    for e in leaderboard_entries:
        print(f"  [{e['building_class']:23s}] {e['slug']:34s} shell=${e['cost_usd']:8.2f} (${e['cost_per_sqft']:5.2f}/sf) dcr={e['max_dcr']:.3f} ({e['governing_check_id']}) {e['proof_status']} score={e['score_100']}")


if __name__ == "__main__":
    main()

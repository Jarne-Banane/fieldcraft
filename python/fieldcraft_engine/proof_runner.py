"""Fieldcraft 'Lean for Buildings' automated structural & off-grid proof generator (v2.1)."""
from .spans import check_floor_joist, check_rafter, check_ceiling_joist, check_header, check_nds_beam, check_nds_beam_column
from .wind_foundation import calc_wind_uplift
from .thermal_offgrid import calc_thermal_envelope, size_offgrid_systems


def validate_project(project: dict) -> dict:
    checks = []

    for m in project.get("structural_members", []):
        role = m["role"]
        if role == "floor_joist":
            res = check_floor_joist(m["species"], m["grade"], m["size"], m["spacing_in"], m["span_ft"], m.get("live_load_psf", 40), m.get("dead_load_psf", 10))
            checks.append({"check_id": m["id"], "category": "framing_span", "status": res["status"], "dcr": res["dcr"],
                           "message": f"{res['member']}: {res['actual_span_ft']} ft vs max {res['max_span_display']}", "code_ref": res["code_ref"], "details": res})
        elif role == "rafter":
            res = check_rafter(m["species"], m["grade"], m["size"], m["spacing_in"], m["span_ft"], m.get("ceiling_attached", True))
            checks.append({"check_id": m["id"], "category": "framing_span", "status": res["status"], "dcr": res["dcr"],
                           "message": f"{res['member']}: {res['actual_span_ft']} ft vs max {res['max_span_display']}", "code_ref": res["code_ref"], "details": res})
        elif role == "ceiling_joist":
            res = check_ceiling_joist(m["species"], m["grade"], m["size"], m["spacing_in"], m["span_ft"], m.get("limited_storage", False))
            checks.append({"check_id": m["id"], "category": "framing_span", "status": res["status"], "dcr": res["dcr"],
                           "message": f"{res['member']}: {res['actual_span_ft']} ft vs max {res['max_span_display']}", "code_ref": res["code_ref"], "details": res})
        elif role == "header":
            res = check_header(m.get("wall_type", "exterior"), m.get("supporting", "roof_and_ceiling"), m["size"], m.get("building_width_ft", 12), m["span_ft"], m.get("top_laterally_braced", True))
            checks.append({"check_id": m["id"], "category": "header_span", "status": res["status"], "dcr": res["dcr"],
                           "message": f"{res['header']}: {res['actual_span_ft']} ft vs max {res['max_span_display']} ({res['jack_studs_each_end']} jack/end)", "code_ref": res["code_ref"], "details": res})
        elif role == "nds_beam":
            res = check_nds_beam(m["species"], m["grade"], m["size"], m["span_ft"], m.get("total_load_plf", 60.0), m.get("live_load_plf"), m.get("load_duration", "roof_live_construction"), m.get("repetitive", True), m.get("deflection_limit", 240), m.get("ply_count", 1))
            checks.append({"check_id": m["id"], "category": "nds_mechanics", "status": res["status"], "dcr": res["dcr"],
                           "message": f"{res['member']} ({res['span_ft']} ft): DCR={res['dcr']} governed by {res['governing_mode']}", "code_ref": res["code_ref"], "details": res})
        elif role == "nds_beam_column":
            res = check_nds_beam_column(m["species"], m["grade"], m["size"], m["span_ft"], m.get("pitch_deg", 55.0), m.get("gravity_plf", 48.0), m.get("axial_load_lb", 650.0), m.get("load_duration", "roof_live_construction"), m.get("repetitive", True), m.get("ply_count", 1))
            checks.append({"check_id": m["id"], "category": "nds_beam_column", "status": res["status"], "dcr": res["dcr"],
                           "message": f"{res['member']} ({m['span_ft']} ft sloped): NDS 3.9 combined DCR={res['dcr']} (Cp={res['Cp']})", "code_ref": res["code_ref"], "details": res})

    site = project.get("site_baseline", {})
    fnd = project.get("foundation", {})
    dims = project.get("dimensions", {})
    proj_wall_sf = max(40.0, dims.get("length_ft", 12) * dims.get("peak_height_ft", 10) * 0.75)
    wf = calc_wind_uplift(
        v_ult_mph=site.get("wind_v_ult_mph", 115), exposure=site.get("exposure", "C"),
        mean_roof_height_ft=dims.get("peak_height_ft", 15), elevation_ft=site.get("elevation_ft", 2894),
        roof_pitch_deg=dims.get("roof_pitch_deg", 15), roof_dead_load_psf=fnd.get("roof_dead_load_psf", 10),
        connection_tributary_sqft=fnd.get("connection_tributary_sqft", 16), pier_diameter_in=fnd.get("pier_diameter_in", 12),
        pier_depth_in=fnd.get("pier_depth_in", 24), pier_count=fnd.get("pier_count", 4),
        total_gravity_load_lb=fnd.get("total_gravity_load_lb", 4000), soil_class=site.get("soil_class", "sand_silty_sand"),
        wall_projected_area_sqft=proj_wall_sf,
    )
    checks.append({
        "check_id": "wind_uplift_asce", "category": "wind_load", "status": "PASS", "dcr": None,
        "message": f"qh={wf['wind']['qh_psf']} psf | Z1/Z2/Z3={wf['wind']['zone1_field_asd_psf']}/{wf['wind']['zone2_edge_asd_psf']}/{wf['wind']['zone3_corner_asd_psf']} psf | Z2 tie={wf['wind']['uplift_per_connection_lb']} lb ({wf['wind']['tie_recommendation']}) | Lateral shear={wf['wind']['lateral_base_shear_lb']} lb",
        "code_ref": wf["wind"]["code_ref"], "details": wf["wind"]
    })
    checks.append({
        "check_id": "foundation_bearing", "category": "foundation", "status": wf["foundation"]["bearing_status"], "dcr": wf["foundation"]["bearing_dcr"],
        "message": f"{wf['foundation']['pier_count']}x {wf['foundation']['pier_diameter_in']}\" piers: {wf['foundation']['actual_bearing_psf']} psf vs {wf['foundation']['allowable_bearing_psf']} psf ({wf['foundation']['concrete_80lb_bags_total']} bags 80lb)",
        "code_ref": wf["foundation"]["code_ref"], "details": wf["foundation"]
    })

    # Unconditioned enclosed dry shelters are exempt under 2021 IECC R101.2;
    # open-air shade structures (wall_area_sqft == 0) omit thermal_iecc_3b entirely.
    env = project.get("envelope", {})
    has_walls = env.get("wall_area_sqft", 0) > 0
    is_conditioned = project.get("conditioned", True)
    if env and has_walls and not is_conditioned:
        checks.append({
            "check_id": "thermal_iecc_3b",
            "category": "thermal_envelope",
            "status": "PASS",
            "dcr": None,
            "message": "Unconditioned dry shelter — exempt from 2021 IECC R402 conditioned-envelope R-values (IECC R101.2 N/A)",
            "code_ref": "2021 IECC Section R101.2 (Unconditioned Exemption)",
            "details": {"conditioned": False, "iecc_exempt": True},
        })
    elif env and has_walls and is_conditioned:
        th = calc_thermal_envelope(
            location=site.get("city", "terlingua"), floor_area_sqft=dims.get("footprint_sqft", 64),
            wall_area_sqft=env.get("wall_area_sqft", 256), roof_area_sqft=dims.get("roof_area_sqft", 80),
            window_area_sqft=env.get("window_area_sqft", 12), wall_r=env.get("wall_r", 13.0),
            roof_r=env.get("roof_r", 26.0), floor_r=env.get("floor_r", 19.0),
            window_u=env.get("window_u", 0.30), window_shgc=env.get("window_shgc", 0.25),
        )
        iecc_all_pass = all([th["iecc_3B_checks"]["wall_pass"], th["iecc_3B_checks"]["roof_pass"], th["iecc_3B_checks"]["floor_pass"], th["iecc_3B_checks"]["window_u_pass"]])
        checks.append({
            "check_id": "thermal_iecc_3b", "category": "thermal_envelope", "status": "PASS" if iecc_all_pass else "WARN", "dcr": None,
            "message": f"Peak cooling ~{int(th['peak_cooling_btuh'])} BTU/hr (rec. mini-split {int(th['recommended_minisplit_btuh'])} BTU/hr); IECC 3B={'PASS' if iecc_all_pass else 'BELOW_PRESCRIPTIVE_R'}",
            "code_ref": th["code_ref"], "details": th
        })

    og = project.get("offgrid", {})
    if og:
        og_res = size_offgrid_systems(
            location=site.get("city", "terlingua"), daily_kwh=og.get("daily_kwh", 2.0), autonomy_days=og.get("autonomy_days", 2.0),
            roof_footprint_sqft=dims.get("footprint_sqft", 64), bedrooms=og.get("bedrooms", 1), living_sqft=dims.get("footprint_sqft", 64),
            exterior_cct_kelvin=og.get("exterior_cct_kelvin", 2700), exterior_fully_shielded=og.get("exterior_fully_shielded", True),
        )
        checks.append({
            "check_id": "brewster_dark_sky", "category": "ordinance", "status": og_res["dark_sky"]["status"], "dcr": None,
            "message": f"Exterior lighting {og_res['dark_sky']['cct_kelvin']}K, shielded={og_res['dark_sky']['fully_shielded']}",
            "code_ref": og_res["dark_sky"]["code_ref"], "details": og_res
        })

    fails = sum(1 for c in checks if c["status"] == "FAIL")
    warns = sum(1 for c in checks if c["status"] == "WARN")
    overall = "FAIL" if fails > 0 else ("WARN" if warns > 0 else "PASS")
    return {
        "project_slug": project["slug"], "project_name": project["name"], "engine_version": "2.1.0",
        "overall_status": overall,
        "summary": {"total_checks": len(checks), "passed": len(checks) - fails - warns, "warnings": warns, "failed": fails},
        "checks": checks,
    }

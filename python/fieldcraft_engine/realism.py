"""Solo-Builder Feasibility & Permit-Threshold Analyzer for Fieldcraft projects."""


def compute_realism_badges(project: dict, bom_rows: list) -> dict:
    dims = project["dimensions"]
    sqft = dims["footprint_sqft"]
    arch = project.get("architecture", "shed")
    total_wt = project.get("metrics", {}).get("total_weight_lb", 4000)

    # Estimate heaviest single lift & longest stock member
    if arch == "solar_ramada":
        heaviest_lift_lb, longest_ft, tool_tier = 186, 20, "Welder + Angle Grinder + 2-Person Lift"
    elif arch in ("tipi_pyramid", "two_tier_tipi"):
        heaviest_lift_lb, longest_ft, tool_tier = 82, 20, "Circular Saw + Impact + Gin Pole (2-Person)"
    elif dims.get("width_ft", 8) >= 16 or sqft > 300:
        heaviest_lift_lb, longest_ft, tool_tier = 95, 16, "Circular Saw + Framing Nailer + 2-Person Wall Raise"
    else:
        heaviest_lift_lb, longest_ft, tool_tier = 72, 16, "Solo-Friendly (Circular Saw + Impact Driver)"

    vehicle = (
        "Pickup Truck (8' bed + rack)" if (longest_ft <= 12 and total_wt <= 2200)
        else ("16' Tandem Utility Trailer (7k GVWR)" if longest_ft <= 18 else "20' Flatbed / Deckover Trailer (10k GVWR)")
    )

    # IRC R105.2 accessory permit-exempt thresholds
    if sqft <= 120:
        permit_tier = "IRC R105.2 Exempt (<=120 sq ft)"
    elif sqft <= 200:
        permit_tier = "IRC R105.2 Exempt (<=200 sq ft detached)"
    else:
        permit_tier = "Unincorporated / Permit Required (>200 sq ft)"

    return {
        "solo_feasible": heaviest_lift_lb <= 75 and arch in ("shed", "gable") and sqft <= 200,
        "heaviest_single_lift_lb": heaviest_lift_lb,
        "longest_member_ft": longest_ft,
        "vehicle_class": vehicle,
        "tool_tier": tool_tier,
        "permit_threshold": permit_tier,
    }

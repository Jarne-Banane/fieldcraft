"""IRC 2021 framing span/header lookup and AWC NDS 2018/2024 beam mechanics validator."""
import math
from .loader import load_dataset


def _fmt_ft_in(inches: float) -> str:
    total_in = int(round(inches))
    return f"{total_in // 12}-{total_in % 12}"


def check_floor_joist(
    species: str,
    grade: str,
    size: str,
    spacing_in: float,
    span_ft: float,
    live_load_psf: int = 40,
    dead_load_psf: int = 10,
) -> dict:
    data = load_dataset("irc_2021/floor_joists.json")
    if live_load_psf <= 30:
        table_key = "R502.3.1(1)_LL30_DL10_L360"
    elif dead_load_psf <= 10:
        table_key = "R502.3.1(2)_LL40_DL10_L360"
    else:
        table_key = "R502.3.1(2)_LL40_DL20_L360"

    table = data["tables"][table_key]
    sp_key = str(int(spacing_in) if float(spacing_in).is_integer() else spacing_in)
    entry = table["spans"][sp_key][species][grade][size]
    max_ft = entry["inches"] / 12.0
    dcr = round(span_ft / max_ft, 3)
    status = "PASS" if span_ft <= max_ft + 1e-6 else "FAIL"
    return {
        "status": status,
        "member": f"{size} {species} {grade} @ {sp_key}\" o.c.",
        "actual_span_ft": round(span_ft, 3),
        "max_span_ft": round(max_ft, 3),
        "max_span_display": entry["display"],
        "dcr": dcr,
        "code_ref": f"2021 IRC Table {table_key.split('_')[0]} ({table['title']})",
        "source_url": data["metadata"]["sources"][0]["url"],
    }


def check_rafter(
    species: str,
    grade: str,
    size: str,
    spacing_in: float,
    horiz_span_ft: float,
    ceiling_attached: bool = True,
) -> dict:
    data = load_dataset("irc_2021/rafters.json")
    table_key = "R802.4.1(2)_LL20_DL10_L240" if ceiling_attached else "R802.4.1(1)_LL20_DL10_L180"
    table = data["tables"][table_key]
    sp_key = str(int(spacing_in) if float(spacing_in).is_integer() else spacing_in)
    entry = table["spans"][sp_key][species][grade][size]
    max_ft = entry["inches"] / 12.0
    dcr = round(horiz_span_ft / max_ft, 3)
    status = "PASS" if (horiz_span_ft <= max_ft + 1e-6 or entry["exceeds_26ft"]) else "FAIL"
    return {
        "status": status,
        "member": f"{size} {species} {grade} @ {sp_key}\" o.c.",
        "actual_span_ft": round(horiz_span_ft, 3),
        "max_span_ft": round(max_ft, 3),
        "max_span_display": entry["display"],
        "exceeds_26ft": entry["exceeds_26ft"],
        "dcr": dcr,
        "code_ref": f"2021 IRC Table {table_key.split('_')[0]} ({table['title']})",
        "source_url": data["metadata"]["sources"][0]["url"],
    }


def check_ceiling_joist(
    species: str,
    grade: str,
    size: str,
    spacing_in: float,
    span_ft: float,
    limited_storage: bool = False,
) -> dict:
    data = load_dataset("irc_2021/ceiling_joists.json")
    table_key = "R802.5.1(2)_LL20_DL10_L240" if limited_storage else "R802.5.1(1)_LL10_DL5_L240"
    table = data["tables"][table_key]
    sp_key = str(int(spacing_in) if float(spacing_in).is_integer() else spacing_in)
    entry = table["spans"][sp_key][species][grade][size]
    max_ft = entry["inches"] / 12.0
    dcr = round(span_ft / max_ft, 3)
    status = "PASS" if (span_ft <= max_ft + 1e-6 or entry["exceeds_26ft"]) else "FAIL"
    return {
        "status": status,
        "member": f"{size} {species} {grade} @ {sp_key}\" o.c.",
        "actual_span_ft": round(span_ft, 3),
        "max_span_ft": round(max_ft, 3),
        "max_span_display": entry["display"],
        "dcr": dcr,
        "code_ref": f"2021 IRC Table {table_key.split('_')[0]} ({table['title']})",
        "source_url": data["metadata"]["sources"][0]["url"],
    }


def check_header(
    wall_type: str,
    supporting: str,
    size: str,
    building_width_ft: float,
    clear_span_ft: float,
    top_laterally_braced: bool = True,
) -> dict:
    """Validate exterior (Table R602.7(1)) or interior (Table R602.7(2)) header with linear width interpolation."""
    data = load_dataset("irc_2021/headers_and_girders.json")
    table_name = "exterior_bearing_R602_7_1_snow30" if wall_type == "exterior" else "interior_bearing_R602_7_2"
    row = data[table_name][supporting][size]

    # Clamp and linearly interpolate between 12, 24, 36 ft per Footnote c
    w = max(12.0, min(36.0, float(building_width_ft)))
    if w <= 24.0:
        t = (w - 12.0) / 12.0
        max_in = row["12"]["inches"] * (1 - t) + row["24"]["inches"] * t
        nj = max(row["12"]["jack_studs"], row["24"]["jack_studs"]) if t > 0 else row["12"]["jack_studs"]
    else:
        t = (w - 24.0) / 12.0
        max_in = row["24"]["inches"] * (1 - t) + row["36"]["inches"] * t
        nj = max(row["24"]["jack_studs"], row["36"]["jack_studs"]) if t > 0 else row["24"]["jack_studs"]

    # Footnote f: 0.70 multiplier if top of 2x8/2x10/2x12 is not laterally braced
    unbraced_applied = False
    if not top_laterally_braced and any(d in size for d in ("2x8", "2x10", "2x12")):
        max_in *= data["metadata"]["unbraced_top_multiplier"]
        unbraced_applied = True

    max_ft = max_in / 12.0
    dcr = round(clear_span_ft / max_ft, 3)
    status = "PASS" if clear_span_ft <= max_ft + 1e-6 else "FAIL"
    return {
        "status": status,
        "header": f"{size} ({wall_type}, {supporting})",
        "building_width_ft": building_width_ft,
        "actual_span_ft": round(clear_span_ft, 3),
        "max_span_ft": round(max_ft, 3),
        "max_span_display": _fmt_ft_in(max_in),
        "jack_studs_each_end": nj,
        "unbraced_top_070_applied": unbraced_applied,
        "dcr": dcr,
        "code_ref": "2021 IRC Table R602.7(1)" if wall_type == "exterior" else "2021 IRC Table R602.7(2)",
        "source_url": data["metadata"]["sources"][0]["url"],
    }


def check_nds_beam(
    species: str,
    grade: str,
    size: str,
    span_ft: float,
    total_load_plf: float,
    live_load_plf: float = None,
    load_duration: str = "roof_live_construction",
    repetitive: bool = True,
    deflection_limit: int = 240,
    ply_count: int = 1,
) -> dict:
    """Exact AWC NDS 2018/2024 ASD beam check (bending, shear, deflection) for custom spans, pitches, or girders."""
    nds = load_dataset("nds_2024/lumber_design_values.json")
    sec = nds["section_properties_table_1B"][size]
    cd = nds["adjustment_factors"]["load_duration_CD"][load_duration]
    cr = nds["adjustment_factors"]["repetitive_member_Cr"] if repetitive else 1.0

    if species == "SYP":
        props = nds["southern_pine_table_4B"]["by_size_and_grade"][size][grade]
        cf_b = 1.0  # Built into Table 4B
    else:
        props = nds["table_4A_species"][species]["grades"][grade]
        cf_b = nds["adjustment_factors"]["table_4A_size_factors_CF"][size]["Fb_2_3_thick"]

    Fb_prime = props["Fb"] * cd * cf_b * cr
    Fv_prime = props["Fv"] * cd
    E = props["E"]

    L_in = span_ft * 12.0
    w_pli = total_load_plf / 12.0
    w_live_pli = (live_load_plf if live_load_plf is not None else total_load_plf * 0.67) / 12.0

    # Bending
    M_max_inlb = (w_pli * (L_in ** 2)) / 8.0
    fb_actual = M_max_inlb / (ply_count * sec["Sx_in3"])
    dcr_bending = fb_actual / Fb_prime

    # Shear
    V_max_lb = (w_pli * L_in) / 2.0
    fv_actual = (1.5 * V_max_lb) / (ply_count * sec["area_in2"])
    dcr_shear = fv_actual / Fv_prime

    # Live-load deflection
    delta_in = (5.0 * w_live_pli * (L_in ** 4)) / (384.0 * E * ply_count * sec["Ix_in4"])
    delta_allow_in = L_in / float(deflection_limit)
    dcr_deflection = delta_in / delta_allow_in

    governing_dcr = max(dcr_bending, dcr_shear, dcr_deflection)
    governing_mode = (
        "bending" if governing_dcr == dcr_bending
        else ("shear" if governing_dcr == dcr_shear else "deflection")
    )
    return {
        "status": "PASS" if governing_dcr <= 1.0 else "FAIL",
        "member": f"{ply_count}x {size} {species} {grade}",
        "span_ft": round(span_ft, 3),
        "governing_mode": governing_mode,
        "dcr": round(governing_dcr, 3),
        "bending": {"fb_psi": round(fb_actual, 1), "Fb_prime_psi": round(Fb_prime, 1), "dcr": round(dcr_bending, 3)},
        "shear": {"fv_psi": round(fv_actual, 1), "Fv_prime_psi": round(Fv_prime, 1), "dcr": round(dcr_shear, 3)},
        "deflection": {
            "delta_in": round(delta_in, 3),
            "allowable_in": round(delta_allow_in, 3),
            "ratio": f"L/{int(round(L_in / delta_in))}" if delta_in > 0 else "L/inf",
            "dcr": round(dcr_deflection, 3),
        },
        "factors": {"CD": cd, "CF": cf_b, "Cr": cr},
        "code_ref": "AWC NDS 2018/2024 Supplement Tables 1B, 2.3.2, 4A/4B",
        "source_url": nds["metadata"]["sources"][0]["url"],
    }


def check_nds_beam_column(
    species: str,
    grade: str,
    size: str,
    sloped_length_ft: float,
    pitch_deg: float,
    gravity_plf: float,
    axial_load_lb: float,
    load_duration: str = "roof_live_construction",
    repetitive: bool = True,
    ply_count: int = 1,
) -> dict:
    """AWC NDS Section 3.9 combined bending + axial compression check for inclined rafters/tipi poles."""
    nds = load_dataset("nds_2024/lumber_design_values.json")
    sec = nds["section_properties_table_1B"][size]
    cd = nds["adjustment_factors"]["load_duration_CD"][load_duration]
    cr = nds["adjustment_factors"]["repetitive_member_Cr"] if repetitive else 1.0

    if species == "SYP":
        props = nds["southern_pine_table_4B"]["by_size_and_grade"][size][grade]
        cf_b, cf_c = 1.0, 1.0
    else:
        props = nds["table_4A_species"][species]["grades"][grade]
        cf_b = nds["adjustment_factors"]["table_4A_size_factors_CF"][size]["Fb_2_3_thick"]
        cf_c = nds["adjustment_factors"]["table_4A_size_factors_CF"][size]["Fc"]

    Fb_prime = props["Fb"] * cd * cf_b * cr
    Fc_star = props["Fc"] * cd * cf_c
    Emin_prime = props["Emin"]

    L_in = sloped_length_ft * 12.0
    # Unbraced buckling length in strong axis (sheathing braces weak axis)
    le_d = L_in / sec["d_in"]
    FcE = (0.822 * Emin_prime) / (le_d ** 2)
    c_param = 0.8  # Sawn lumber
    ratio = FcE / Fc_star
    Cp = ((1.0 + ratio) / (2.0 * c_param)) - math.sqrt((((1.0 + ratio) / (2.0 * c_param)) ** 2) - (ratio / c_param))
    Fc_prime = Fc_star * Cp

    # Normal-to-rafter bending load: w_perp = gravity_plf * cos(pitch)
    w_perp_pli = (gravity_plf * math.cos(math.radians(pitch_deg))) / 12.0
    M_max_inlb = (w_perp_pli * (L_in ** 2)) / 8.0
    fb = M_max_inlb / (ply_count * sec["Sx_in3"])
    fc = axial_load_lb / (ply_count * sec["area_in2"])

    # NDS Eq. 3.9-3 interaction
    if fc >= FcE:
        interaction = 9.99
    else:
        interaction = ((fc / Fc_prime) ** 2) + (fb / (Fb_prime * (1.0 - (fc / FcE))))

    return {
        "status": "PASS" if interaction <= 1.0 else "FAIL",
        "member": f"{ply_count}x {size} {species} {grade} @ {pitch_deg}°",
        "dcr": round(interaction, 3),
        "fb_psi": round(fb, 1),
        "Fb_prime_psi": round(Fb_prime, 1),
        "fc_psi": round(fc, 1),
        "Fc_prime_psi": round(Fc_prime, 1),
        "FcE_psi": round(FcE, 1),
        "Cp": round(Cp, 3),
        "code_ref": "AWC NDS Section 3.9 (Combined Bending + Axial Compression, Eq. 3.9-3)",
        "source_url": nds["metadata"]["sources"][0]["url"],
    }

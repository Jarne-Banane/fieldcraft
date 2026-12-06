"""ASCE 7-22 Zone 1/2/3 wind uplift, overhang suction, lateral shear & IRC R401.4.1 foundation bearing."""
import math
from .loader import load_dataset


def _interp_kz(height_ft: float, exposure: str, kz_table: dict) -> float:
    heights = [15.0, 20.0, 25.0, 30.0]
    h = max(15.0, min(30.0, float(height_ft)))
    for i in range(len(heights) - 1):
        h0, h1 = heights[i], heights[i + 1]
        if h0 <= h <= h1:
            t = (h - h0) / (h1 - h0)
            return kz_table[str(int(h0))][exposure] * (1 - t) + kz_table[str(int(h1))][exposure] * t
    return kz_table["15"][exposure]


def calc_wind_uplift(
    v_ult_mph: float = 115.0,
    exposure: str = "C",
    mean_roof_height_ft: float = 15.0,
    elevation_ft: float = 2894.0,
    kzt: float = 1.0,
    roof_pitch_deg: float = 15.0,
    roof_dead_load_psf: float = 10.0,
    connection_tributary_sqft: float = 16.0,
    pier_diameter_in: float = 12.0,
    pier_depth_in: float = 24.0,
    pier_count: int = 4,
    total_gravity_load_lb: float = 3500.0,
    soil_class: str = "sand_silty_sand",
    wall_projected_area_sqft: float = 160.0,
) -> dict:
    """Compute ASCE 7-22 velocity pressure qh, Zone 1/2/3 & overhang net ASD uplift, lateral base shear, and pier bearing."""
    asce = load_dataset("asce_7_22/west_texas_loads_and_soils.json")
    wc = asce["wind_constants"]
    kz = _interp_kz(mean_roof_height_ft, exposure, wc["Kz_table_26_10_1"])
    ke = math.exp(-0.0000362 * elevation_ft)
    kd = wc["Kd_buildings"]  # 0.85

    qh_psf = 0.00256 * kz * kzt * ke * (v_ult_mph ** 2)

    # ASCE 7-22 C&C enclosed-building uplift envelopes (|GCp| + |GCpi=0.18|) for Zone 1 (Field), Zone 2 (Edge), Zone 3 (Corner)
    if roof_pitch_deg < 10.0:
        z1, z2, z3, ovh = 1.38, 1.98, 2.58, 2.30
    elif roof_pitch_deg <= 27.0:
        z1, z2, z3, ovh = 1.18, 1.78, 2.28, 2.10
    else:
        z1, z2, z3, ovh = 1.08, 1.48, 1.78, 1.80

    def net_asd(gcp):
        return round(max(0.0, qh_psf * kd * gcp * wc["asd_wind_factor"] - 0.6 * roof_dead_load_psf), 2)

    z1_asd = net_asd(z1)
    z2_asd = net_asd(z2)
    z3_asd = net_asd(z3)
    ovh_asd = net_asd(ovh)
    # Design tie-down using Zone 2 (Edge) governing for perimeter rafters
    uplift_per_connection_lb = round(z2_asd * connection_tributary_sqft, 1)

    if uplift_per_connection_lb <= 450:
        tie_rec = "Simpson H2.5A hurricane tie (~600 lb uplift rated)"
    elif uplift_per_connection_lb <= 950:
        tie_rec = "Simpson H10A / H1 hurricane tie (~1,000+ lb uplift rated)"
    else:
        tie_rec = "Engineered strap/hold-down (Simpson LSTA/MSTA or HTT4 + threaded rod)"

    # MWFRS Lateral Base Shear (GCpf_net ~ 1.30 windward+leeward)
    lateral_asd_psf = round(qh_psf * kd * 1.30 * wc["asd_wind_factor"], 2)
    base_shear_lb = round(lateral_asd_psf * wall_projected_area_sqft, 1)
    # IRC R602.10 Wood Structural Panel (WSP) braced wall capacity ~250 plf ASD conservative
    min_braced_wall_ft = round(base_shear_lb / 250.0, 2)

    # Concrete pier ballast & IRC R401.4.1 soil bearing
    cm = asce["concrete_mix_constants"]
    radius_ft = (pier_diameter_in / 2.0) / 12.0
    pier_area_sqft = math.pi * (radius_ft ** 2)
    pier_vol_cuft = pier_area_sqft * (pier_depth_in / 12.0)
    pier_weight_lb = pier_vol_cuft * cm["unit_weight_pcf"]
    total_bags_80lb = math.ceil((pier_vol_cuft * pier_count) / cm["bag_80lb_yield_cuft"])

    soil = asce["soil_bearing_R401_4_1"][soil_class]
    total_bearing_area_sqft = pier_area_sqft * pier_count
    actual_bearing_psf = (total_gravity_load_lb + pier_weight_lb * pier_count) / total_bearing_area_sqft
    bearing_dcr = actual_bearing_psf / soil["bearing_psf"]

    return {
        "wind": {
            "v_ult_mph": v_ult_mph,
            "exposure": exposure,
            "Kz": round(kz, 3),
            "Ke": round(ke, 3),
            "Kd": kd,
            "qh_psf": round(qh_psf, 2),
            "zone1_field_asd_psf": z1_asd,
            "zone2_edge_asd_psf": z2_asd,
            "zone3_corner_asd_psf": z3_asd,
            "overhang_asd_psf": ovh_asd,
            "net_uplift_asd_psf": z2_asd,
            "uplift_per_connection_lb": uplift_per_connection_lb,
            "lateral_base_shear_lb": base_shear_lb,
            "min_braced_wall_length_ft": min_braced_wall_ft,
            "tie_recommendation": tie_rec,
            "code_ref": "ASCE 7-22 Eq. 26.10-1 (Zones 1/2/3 + Lateral) & IRC R602.10",
        },
        "foundation": {
            "pier_diameter_in": pier_diameter_in,
            "pier_depth_in": pier_depth_in,
            "pier_count": pier_count,
            "pier_dead_weight_each_lb": round(pier_weight_lb, 1),
            "total_pier_ballast_lb": round(pier_weight_lb * pier_count, 1),
            "concrete_80lb_bags_total": total_bags_80lb,
            "soil_class": soil["label"],
            "allowable_bearing_psf": soil["bearing_psf"],
            "actual_bearing_psf": round(actual_bearing_psf, 1),
            "bearing_dcr": round(bearing_dcr, 3),
            "bearing_status": "PASS" if bearing_dcr <= 1.0 else "FAIL",
            "code_ref": "2021 IRC Table R401.4.1",
        },
        "source_urls": [s["url"] for s in asce["metadata"]["sources"][:5]],
    }

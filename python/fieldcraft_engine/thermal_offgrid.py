"""IECC 2021 Zone 3B thermal envelope, West Texas solar/rainwater/septic, Dark-Sky & NEC voltage drop."""
import math
from .loader import load_dataset


def calc_thermal_envelope(
    location: str = "terlingua",
    floor_area_sqft: float = 512.0,
    wall_area_sqft: float = 768.0,
    roof_area_sqft: float = 550.0,
    window_area_sqft: float = 64.0,
    wall_r: float = 14.5,
    roof_r: float = 26.0,
    floor_r: float = 19.0,
    window_u: float = 0.28,
    window_shgc: float = 0.25,
    ach_infiltration: float = 0.35,
    ceiling_height_ft: float = 8.5,
) -> dict:
    """Compute assembly UA, IECC 2021 Zone 3B compliance flags, and West Texas peak cooling/heating BTUh."""
    data = load_dataset("desert_offgrid/thermal_climate_offgrid.json")
    iecc = data["iecc_2021_climate_zone_3B"]
    temps = (
        data["climate_monthly"]["design_temps_F"]["alpine_proxy_marfa"]
        if location.lower() == "alpine"
        else data["climate_monthly"]["design_temps_F"]["terlingua_desert_floor"]
    )

    dt_cool = max(0.0, temps["cooling_1pct_F"] - 75.0)
    dt_heat = max(0.0, 70.0 - temps["heating_99pct_F"])

    net_wall_sqft = max(0.0, wall_area_sqft - window_area_sqft)
    ua_wall = net_wall_sqft / wall_r
    ua_roof = roof_area_sqft / roof_r
    ua_floor = floor_area_sqft / floor_r
    ua_win = window_area_sqft * window_u
    ua_total = ua_wall + ua_roof + ua_floor + ua_win

    # Infiltration: 0.018 * Volume_cuft * ACH * dT
    vol_cuft = floor_area_sqft * ceiling_height_ft
    inf_btu_per_f = 0.018 * vol_cuft * ach_infiltration

    # Peak cooling: conductive + infiltration + solar gain (~150 Btu/hr-sf * SHGC) + internal (800 Btu/hr)
    cooling_btuh = (ua_total + inf_btu_per_f) * dt_cool + (window_area_sqft * 150.0 * window_shgc) + 800.0
    # Add 20% latent/ductless safety margin
    recommended_cooling_btuh = cooling_btuh * 1.20
    heating_btuh = (ua_total + inf_btu_per_f) * dt_heat

    win_u_limit = iecc["fenestration_U_max_over_4000ft"] if temps["elevation_ft"] > 4000 else iecc["fenestration_U_max"]
    return {
        "location": location,
        "design_temps_F": temps,
        "ua_total_btu_hr_F": round(ua_total, 2),
        "peak_cooling_btuh": round(cooling_btuh, 0),
        "recommended_minisplit_btuh": round(recommended_cooling_btuh, 0),
        "peak_heating_btuh": round(heating_btuh, 0),
        "iecc_3B_checks": {
            "wall_u_actual": round(1.0 / wall_r, 3),
            "wall_u_max": iecc["wood_frame_wall_U_max"],
            "wall_pass": (1.0 / wall_r) <= iecc["wood_frame_wall_U_max"],
            "roof_u_actual": round(1.0 / roof_r, 3),
            "roof_u_max": iecc["ceiling_U_max"],
            "roof_pass": (1.0 / roof_r) <= iecc["ceiling_U_max"],
            "floor_u_actual": round(1.0 / floor_r, 3),
            "floor_u_max": iecc["floor_U_max"],
            "floor_pass": (1.0 / floor_r) <= iecc["floor_U_max"],
            "window_u_pass": window_u <= win_u_limit,
            "window_shgc_pass": window_shgc <= iecc["fenestration_SHGC_max"],
        },
        "code_ref": "2021 IECC Table R402.1.2 / R402.1.3 (Climate Zone 3B)",
    }


def size_offgrid_systems(
    location: str = "terlingua",
    daily_kwh: float = 12.0,
    autonomy_days: float = 2.0,
    roof_footprint_sqft: float = 512.0,
    bedrooms: int = 1,
    living_sqft: float = 512.0,
    water_saving_fixtures: bool = True,
    exterior_cct_kelvin: int = 2700,
    exterior_fully_shielded: bool = True,
) -> dict:
    """Size West Texas off-grid solar PV, LiFePO4 battery, rainwater harvest, TCEQ septic, and Dark-Sky check."""
    data = load_dataset("desert_offgrid/thermal_climate_offgrid.json")
    cm = data["climate_monthly"]
    rw = data["rainwater_catchment"]
    ds = data["brewster_dark_sky_2021"]

    # Solar PV sizing (using worst-month Dec GHI = 3.07 PSH for winter-proof sizing & annual avg 5.36)
    worst_psh = min(cm["west_tx_ghi_kwh_m2_day"])
    avg_psh = sum(cm["west_tx_ghi_kwh_m2_day"]) / 12.0
    derate = 0.78
    pv_kw_annual = daily_kwh / (avg_psh * derate)
    pv_kw_winter_safe = daily_kwh / (worst_psh * derate)
    battery_kwh_lifepo4 = (daily_kwh * autonomy_days) / 0.85  # 85% usable DoD

    # Rainwater catchment (monthly & annual)
    precip_list = cm["alpine_precip_in"] if location.lower() == "alpine" else cm["terlingua_precip_in"]
    cr = rw["metal_roof_runoff_coeff_conservative"]
    monthly_gal = [round(roof_footprint_sqft * p * rw["gal_per_sqft_per_inch"] * cr, 1) for p in precip_list]

    # TCEQ Chapter 285 Table III Septic Sizing (larger of bedroom or sqft tier governs)
    tiers = data["tceq_ossf_septic_table_III"]
    idx_bed = 0 if bedrooms <= 2 else min(3, bedrooms - 2)
    idx_sf = 0 if living_sqft < 1500 else (1 if living_sqft < 2500 else (2 if living_sqft < 3500 else 3))
    tier = tiers[max(idx_bed, idx_sf)]
    gpd = tier["gpd_water_saving"] if water_saving_fixtures else tier["gpd_standard"]

    # Brewster County Dark-Sky check
    dark_sky_pass = (exterior_cct_kelvin <= ds["max_cct_kelvin_mandatory"]) and exterior_fully_shielded

    return {
        "solar": {
            "daily_kwh": daily_kwh,
            "pv_kw_annual_avg": round(pv_kw_annual, 2),
            "pv_kw_winter_safe": round(pv_kw_winter_safe, 2),
            "panels_400w_winter_safe": math.ceil((pv_kw_winter_safe * 1000.0) / 400.0),
            "lifepo4_battery_kwh": round(battery_kwh_lifepo4, 2),
            "server_rack_5kwh_units": math.ceil(battery_kwh_lifepo4 / 5.12),
        },
        "rainwater": {
            "location": location,
            "annual_precip_in": round(sum(precip_list), 2),
            "annual_harvest_gal": round(sum(monthly_gal), 0),
            "monthly_harvest_gal": dict(zip(cm["months"], monthly_gal)),
        },
        "septic_tceq": {
            "design_flow_gpd": gpd,
            "min_tank_gal": tier["min_tank_gal_std"],
            "code_ref": "Texas TCEQ 30 TAC §285.91(3) Table III",
        },
        "dark_sky": {
            "status": "PASS" if dark_sky_pass else "FAIL",
            "cct_kelvin": exterior_cct_kelvin,
            "max_cct_kelvin": ds["max_cct_kelvin_mandatory"],
            "fully_shielded": exterior_fully_shielded,
            "code_ref": "Brewster County Outdoor Lighting Ordinance (2021)",
        },
    }


def check_nec_voltage_drop(
    awg: str,
    current_a: float,
    one_way_length_ft: float,
    voltage_v: float = 48.0,
    max_drop_pct: float = 3.0,
) -> dict:
    """NEC Table 310.16 (75C) copper ampacity & voltage drop check (VD = 2*K*L*I/CM)."""
    data = load_dataset("desert_offgrid/thermal_climate_offgrid.json")
    nec = data["nec_copper_75C"]
    cond = nec["conductors"][str(awg)]
    vd_volts = (2.0 * nec["K_copper_75C"] * one_way_length_ft * current_a) / cond["cmil"]
    vd_pct = (vd_volts / voltage_v) * 100.0
    amp_ok = current_a <= cond["ampacity_75C"]
    vd_ok = vd_pct <= max_drop_pct
    return {
        "status": "PASS" if (amp_ok and vd_ok) else "FAIL",
        "awg": str(awg),
        "ampacity_75C_A": cond["ampacity_75C"],
        "ampacity_pass": amp_ok,
        "voltage_drop_V": round(vd_volts, 3),
        "voltage_drop_pct": round(vd_pct, 2),
        "voltage_drop_pass": vd_ok,
        "code_ref": "NEC Table 310.16 (75°C Copper) & Ch. 9 Table 8 (K=12.9)",
    }

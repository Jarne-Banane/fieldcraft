import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))

from fieldcraft_engine import (
    load_dataset,
    check_floor_joist,
    check_rafter,
    check_ceiling_joist,
    check_header,
    check_nds_beam,
    calc_wind_uplift,
    optimize_1d_cuts,
    optimize_2d_sheets,
    calc_thermal_envelope,
    size_offgrid_systems,
    check_nec_voltage_drop,
    validate_project,
)


class TestFieldcraftEngine(unittest.TestCase):
    def test_floor_joist_irc_exact(self):
        # IRC R502.3.1(2) 40 psf LL, 10 psf DL, 16" o.c., SYP #2 2x8 -> max 11-10 (11.833 ft)
        r = check_floor_joist("SYP", "#2", "2x8", 16, 11.5, 40, 10)
        self.assertEqual(r["status"], "PASS")
        self.assertEqual(r["max_span_display"], "11-10")
        r_fail = check_floor_joist("SYP", "#2", "2x8", 16, 12.5, 40, 10)
        self.assertEqual(r_fail["status"], "FAIL")

    def test_rafter_and_ceiling_joist(self):
        # IRC R802.4.1(2) 16" o.c. SYP #2 2x10 -> 20-3
        r = check_rafter("SYP", "#2", "2x10", 16, 19.0, ceiling_attached=True)
        self.assertEqual(r["status"], "PASS")
        self.assertEqual(r["max_span_display"], "20-3")
        # IRC R802.5.1(1) 24" o.c. DF-L #2 2x6 -> 15-0
        c = check_ceiling_joist("DF-L", "#2", "2x6", 24, 14.0, limited_storage=False)
        self.assertEqual(c["status"], "PASS")
        self.assertEqual(c["max_span_display"], "15-0")

    def test_header_interpolation_and_unbraced(self):
        # IRC R602.7(1) 30 psf snow, roof_and_ceiling, 2-2x8: 12' -> 7-7 (91"), 24' -> 5-9 (69")
        # Midpoint 18' -> 80" (6-8)
        h = check_header("exterior", "roof_and_ceiling", "2-2x8", 18, 6.5, top_laterally_braced=True)
        self.assertEqual(h["status"], "PASS")
        self.assertEqual(h["max_span_display"], "6-8")
        h_unbraced = check_header("exterior", "roof_and_ceiling", "2-2x8", 18, 6.5, top_laterally_braced=False)
        self.assertEqual(h_unbraced["status"], "FAIL")
        self.assertTrue(h_unbraced["unbraced_top_070_applied"])

    def test_nds_beam_syp_tipi_rafter(self):
        res = check_nds_beam("SYP", "#2", "2x10", 11.47, 48.0, 24.0, "roof_live_construction", True, 240, 1)
        self.assertEqual(res["status"], "PASS")
        self.assertLess(res["dcr"], 0.8)

    def test_wind_uplift_west_texas(self):
        res = calc_wind_uplift(v_ult_mph=115, exposure="C", mean_roof_height_ft=15, elevation_ft=2894)
        self.assertGreater(res["wind"]["qh_psf"], 24.0)
        self.assertGreater(res["wind"]["net_uplift_asd_psf"], 10.0)
        self.assertEqual(res["foundation"]["bearing_status"], "PASS")

    def test_1d_and_2d_nesting(self):
        cuts = [{"label": "Joist", "length_in": 93.0, "qty": 7}, {"label": "Rim", "length_in": 96.0, "qty": 2}]
        stocks = [
            {"length_ft": 8, "price_usd": 10.50, "sku": "8FT"},
            {"length_ft": 16, "price_usd": 13.50, "sku": "16FT-DEAL"},
            {"length_ft": 20, "price_usd": 13.93, "sku": "010318"},
        ]
        res1d = optimize_1d_cuts(cuts, stocks, kerf_in=0.125, nominal_size="2x8", species="SYP")
        self.assertEqual(res1d["boards_required"], 5)
        self.assertLess(res1d["waste_pct"], 20.0)

        panels = [{"label": "Wall Panel", "w_in": 48, "h_in": 46, "qty": 4}]
        res2d = optimize_2d_sheets(panels, 48, 96, 0.125)
        self.assertEqual(res2d["sheets_required"], 2)

    def test_thermal_offgrid_and_nec(self):
        th = calc_thermal_envelope("terlingua", 512, 768, 550, 64, 14.5, 26.0, 19.0, 0.28, 0.25)
        self.assertGreater(th["peak_cooling_btuh"], 5000)
        og = size_offgrid_systems("terlingua", 12.0, 2.0, 512, 1, 512, True, 2700, True)
        self.assertEqual(og["dark_sky"]["status"], "PASS")
        self.assertEqual(og["septic_tceq"]["design_flow_gpd"], 180)
        self.assertGreater(og["rainwater"]["annual_harvest_gal"], 3000)
        nec = check_nec_voltage_drop("4/0", 150, 10, 48.0, 3.0)
        self.assertEqual(nec["status"], "PASS")
        self.assertLess(nec["voltage_drop_pct"], 1.0)

    def test_all_three_reference_projects(self):
        for fname in ["mojave_8x8_micro_shelter.json", "cielo_vista_16x32_cabin.json", "terlingua_20ft_tipi.json"]:
            proj = json.loads((ROOT / "projects" / fname).read_text())
            proof = validate_project(proj)
            self.assertNotEqual(proof["overall_status"], "FAIL", f"{fname} failed: {proof}")


if __name__ == "__main__":
    unittest.main()

import json
import sys
import unittest
from pathlib import Path

V4 = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(V4 / "python"))
from fieldcraft_engine.fea_frame import analyze_tipi_20ft_fea


class TestFieldcraftV4(unittest.TestCase):
    def test_3d_fea_equilibrium_and_pass(self):
        res = analyze_tipi_20ft_fea(115.0, 16)
        self.assertEqual(res["status"], "PASS")
        self.assertLess(res["equilibrium_residual_lb"], 1e-3)
        self.assertGreater(res["max_anchor_uplift_lb"], 100.0)
        self.assertLess(res["max_member_dcr"], 0.85)

    def test_dxf_floor_plans_and_laser_kit(self):
        for d in (V4 / "public/projects").iterdir():
            if d.is_dir():
                dxf = (d / "floor_plan.dxf").read_text()
                self.assertIn("ENTITIES", dxf)
                self.assertTrue(dxf.strip().endswith("EOF"))
        kit_dxf = (V4 / "kits/tipi_10_5in_laser_kit.dxf").read_text()
        self.assertIn("CUT", kit_dxf)
        self.assertTrue((V4 / "kits/tipi_10_5in_laser_kit.svg").exists())

    def test_arbitrage_and_seo_pages(self):
        arb = json.loads((V4 / "public/arbitrage_report.json").read_text())
        self.assertEqual(len(arb["unit_benchmarks"]), 8)
        self.assertEqual(len(arb["project_rollups"]), 7)
        for p in ("app/tools/span-calculator/page.tsx", "app/tools/cut-list-optimizer/page.tsx", "app/tools/rainwater-calculator/page.tsx", "app/agents/page.tsx"):
            self.assertTrue((V4 / "nextjs_app_dropin" / p).exists())


if __name__ == "__main__":
    unittest.main()

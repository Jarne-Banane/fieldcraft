import csv
import json
import math
import struct
import unittest
from pathlib import Path

V2 = Path(__file__).resolve().parents[1]


class TestFieldcraftPlatformV21(unittest.TestCase):
    def test_all_seven_compiled_bundles_and_geometry(self):
        manifest = json.loads((V2 / "public/projects/catalog_index.json").read_text())
        core_items = [m for m in manifest if m.get("catalog_tier", "core_v4") == "core_v4"]
        self.assertEqual(len(core_items), 7)
        self.assertGreaterEqual(len(manifest), 15)
        proj_schema = json.loads((V2 / "schemas/project.schema.json").read_text())
        proof_schema = json.loads((V2 / "schemas/structural_proof.schema.json").read_text())
        try:
            import jsonschema
        except ImportError:
            jsonschema = None

        for item in manifest:
            slug = item["slug"]
            is_core = item.get("catalog_tier", "core_v4") == "core_v4"
            pdir = V2 / "public/projects" / slug
            proj = json.loads((pdir / "project.json").read_text())
            proof = json.loads((pdir / "proof.json").read_text())
            if jsonschema:
                jsonschema.validate(proj, proj_schema)
                jsonschema.validate(proof, proof_schema)

            # Verify valid binary glTF 2.0 across all 15 buildings
            glb = (pdir / "model.glb").read_bytes()
            magic, ver, length = struct.unpack("<III", glb[:12])
            self.assertEqual((magic, ver, length), (0x46546C67, 2, len(glb)))
            jlen = struct.unpack("<I", glb[12:16])[0]
            gltf = json.loads(glb[20:20 + jlen].decode())

            # Zero structural FAILs across all 15 buildings
            self.assertEqual(proof["summary"]["failed"], 0, f"{slug} had FAIL checks")

            if not is_core:
                self.assertTrue((pdir / "bom.csv").exists(), f"{slug} missing bom.csv")
                self.assertTrue((pdir / "build_guide.md").exists(), f"{slug} missing build_guide.md")
                continue

            for c in proof["checks"]:
                if c["dcr"] is not None:
                    self.assertLessEqual(c["dcr"], 0.90, f"{slug} {c['check_id']} redline DCR={c['dcr']}")

            # Geometric assertion: Tipi rafters MUST lean INWARD (upper r < lower r)
            if "tipi" in slug:
                rafters = [n for n in gltf["nodes"] if "tipi_rafter" in n["name"]]
                self.assertEqual(len(rafters), 16)
                for r in rafters:
                    p0, p1 = r["extras"]["p0_ft"], r["extras"]["p1_ft"]
                    r0 = math.hypot(p0[0], p0[2])
                    r1 = math.hypot(p1[0], p1[2])
                    self.assertGreater(p1[1], p0[1], f"{slug} rafter not rising")
                    self.assertLess(r1, r0, f"{slug} rafter leaning OUTWARD instead of INWARD!")
                # Confirm no erroneous Cempanel siding in tipi BOM
                with (pdir / "bom.csv").open() as f:
                    bom_text = f.read()
                self.assertNotIn("Cempanel", bom_text)

            # Framed openings & interior layer assertion on rectangular cabins
            if proj["architecture"] in ("shed", "gable"):
                headers = [n for n in gltf["nodes"] if "framing_header" in n["name"]]
                jacks = [n for n in gltf["nodes"] if "framing_jack" in n["name"]]
                interiors = [n for n in gltf["nodes"] if n["extras"]["layer"] == "interior"]
                self.assertGreaterEqual(len(headers), 1, f"{slug} missing 3D headers")
                self.assertGreaterEqual(len(jacks), 2, f"{slug} missing 3D jack studs")
                self.assertGreaterEqual(len(interiors), 1, f"{slug} missing 3D interior layer")

            # Unconditioned ramada must NOT have indoor thermal AC check
            if slug == "desert-solar-ramada-carport":
                cids = [c["check_id"] for c in proof["checks"]]
                self.assertNotIn("thermal_iecc_3b", cids)

    def test_pareto_includes_16x24_and_16x32(self):
        pr = json.loads((V2 / "optimizer/pareto_results.json").read_text())
        self.assertGreaterEqual(pr["total_valid_designs"], 100)
        for fp in ("8x8", "10x12", "12x16", "16x24", "16x32"):
            self.assertIn(fp, pr["by_footprint"])


if __name__ == "__main__":
    unittest.main()

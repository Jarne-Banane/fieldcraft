import json
import struct
import unittest
from pathlib import Path

V3 = Path(__file__).resolve().parents[1]


class TestFieldcraftV3LaunchKit(unittest.TestCase):
    def test_utility_pods_and_glb(self):
        pods = json.loads((V3 / "public/pods/pods_index.json").read_text())
        self.assertEqual(len(pods), 3)
        for p in pods:
            glb = (V3 / "public/pods" / p["slug"] / "model.glb").read_bytes()
            magic, ver, length = struct.unpack("<III", glb[:12])
            self.assertEqual((magic, ver, length), (0x46546C67, 2, len(glb)))

    def test_leaderboard_ci_and_variance_ledgers(self):
        lb = json.loads((V3 / "public/leaderboard.json").read_text())
        self.assertEqual(len(lb["entries"]), 15)
        for e in lb["entries"]:
            p = json.loads((V3 / "public/projects" / e["slug"] / "proof.json").read_text())
            passed = bool(p["checks"]) and all(c["status"] == "PASS" for c in p["checks"])
            self.assertEqual(e["passed_all_gates"], passed)
            self.assertEqual(e["class_rank"] is not None, passed)
            self.assertEqual(e["overall_rank"] is not None, passed)
        self.assertTrue((V3 / ".github/workflows/fieldcraft-proof-ci.yml").exists())
        self.assertTrue((V3 / "docs" / "ANTIGRAVITY_MANIFESTO.md").exists())
        import jsonschema
        vschema = json.loads((V3 / "schemas/variance_ledger.schema.json").read_text())
        for d in (V3 / "public/projects").iterdir():
            if d.is_dir():
                ledger = json.loads((d / "variance_ledger.json").read_text())
                jsonschema.validate(ledger, vschema)


if __name__ == "__main__":
    unittest.main()

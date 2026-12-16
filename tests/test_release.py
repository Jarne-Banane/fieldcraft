import json
import unittest
from pathlib import Path
from agents.score_submission import score_project
from scripts.upgrade_catalog_and_leaderboard import validate_report
from scripts.render_all_thumbnails import load_transformed_primitives

ROOT = Path(__file__).resolve().parents[1]


class ReleaseTests(unittest.TestCase):
    def test_scores_are_consistent(self):
        rows = json.loads((ROOT / 'public/leaderboard.json').read_text())['entries']
        for row in rows:
            result = score_project(ROOT / 'public/projects' / row['slug'])
            for key in ('score_100','max_dcr','proof_status','cost_usd','passed_all_gates'):
                self.assertEqual(result[key],row[key],(row['slug'],key))

    def test_gates_reject_incomplete_or_conflicting_proofs(self):
        for checks in ([],[{'status':'WARN'}],[{'status':'UNTESTED'}]):
            with self.assertRaises(ValueError):
                validate_report(dict(checks=checks,overall_status='PASS',summary={'passed':1}))

    def test_inventory_matches_web_models(self):
        import hashlib
        report=json.loads((ROOT / 'public/model-review.json').read_text())
        files=list((ROOT / 'public').glob('*/*/model.glb'))
        self.assertEqual(len(report),len(files))
        for f in files:
            self.assertEqual(report[f.parent.name]['sha256'],hashlib.sha256(f.read_bytes()).hexdigest())
            self.assertEqual(len(report[f.parent.name]['checks']),5)

    def test_world_bounds_before_viewer_grounding(self):
        path=ROOT / 'public/projects/cielo-vista-16x32-cabin/model.glb'
        world=load_transformed_primitives(ROOT/'model-sources'/path.parent.name/'model.glb',center=False)
        display=load_transformed_primitives(path,center=False)
        self.assertAlmostEqual(min(p['positions'][:,1].min() for p in display),0,places=5)
        view=load_transformed_primitives(path)
        self.assertAlmostEqual(min(p["positions"][:,1].min() for p in view),0,places=5)
        self.assertLess(min(p["positions"][:,1].min() for p in world),0)

    def test_preserve_display_extents(self):
        import numpy as np
        def bounds(path):
            pts=np.vstack([p['positions'] for p in load_transformed_primitives(path)])
            return [pts.min(0),pts.max(0)]
        for path in (ROOT/'public').glob('*/*/model.glb'):
            np.testing.assert_allclose(bounds(path),bounds(ROOT/'model-sources'/path.parent.name/'model.glb'),atol=2e-6)

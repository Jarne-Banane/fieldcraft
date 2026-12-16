# Fieldcraft VII

## Terlingua study

The new independent viewer is in public/tipi/Terlingua.html. It is embedded at the original work link. The original glass-dormer model stays in public/projects for cost and geometry comparisons. All concept lengths are in feet internally. The exported binary scene has a meter scale. Stage controls represent geometric relationships only. The cover is offset visually for clarity. The flat net uses the ideal roof without allowances.

From the repository root, regenerate the model with `node studio/tipi/export.mjs`. The pre-rendered WebP images ship with the source. To regenerate one, use `node studio/tipi/render.mjs 8 hero 2000` or substitute peak, open or frame. Run `node studio/tipi/build.cjs` to bundle the standalone page, then `node studio/tipi/check.cjs` to test the software projection and application controls. Follow with the full site build below.

Explore 175 sculpture studies, fifteen West Texas shelter studies, their material schedules, three utility modules, field notes, and a collection of design tools. The site is a static Next.js export. The optional portable edition embeds project data, geometry and assets for use without a local server.

## Edit the collection

The order of src/lib/collection.json is the editorial order. Keep stable identifiers and slugs, update rank values to match array positions, then run `node scripts/export-ranking.cjs`. Image and download paths are relative to public. In src/lib/families.json the first identifier in each list is the featured version. Put each work in at most one list. Singletons are automatic. Search and file filters run before grouping. Review notes live in src/lib/notes.json. The stock planner and model share src/lib/blank-spec.json. Regenerate the indoor study with `node scripts/armadillo.cjs`. The horse register is a geometry reference in inches, grouped by phase, category, stock and world-space dimensions. Changes to collection counts need matching release assertions in tests/collection.test.cjs. The old catalog is now at /shelters/. The source files in model-sources are the baseline for scripts/prepare_display_models.py. That script rebuilds the display models from those originals, so archive any newer changes first.

## Run the website

Use Node.js 22 or newer, npm and Python 3.11 or newer. Run the following from this directory. The web application uses the committed package lock.

```sh
npm ci
npm run dev
```

For the static site, run `npm run build` and serve the resulting `out/` at the root of the domain. For a local preview, use `python3 -m http.server 8000 --bind 127.0.0.1 --directory out`. For a file you can open directly, run `npm run portable` after the build. That produces `Fieldcraft.html`. The portable builder uses the webpack included with the locked Next.js release. Retest it when upgrading Next.js.

## Reproduce the release checks

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
PYTHONPATH=python python -m unittest discover -s tests -v
python agents/score_submission.py --all --markdown
npm run verify
node scripts/verify-export.cjs
npm run portable
node scripts/portable/check.cjs Fieldcraft.html
node scripts/portable/test-render.cjs Fieldcraft.html
```

The Node tests check both material scopes, module totals, search, shareable state, budget arithmetic and binary loading with Three.js. The Python tests cover the included engine examples, schemas, reports, scoring and model inventory. A successful software test run can coexist with model review flags. The test for consistent saved results does not recompute a structural design or certify the imported tables.

## Edit a published design

- Start in `public/projects/<slug>/`. Historical copies in `projects/`, `catalog_expansion/`, `nextjs_app_dropin/` and `nextjs_upgrade_pack/` are not the website data source. Archive migration scripts can overwrite newer data.
- Keep the model, preview, quantities, design inputs, saved checks and guide together. Inspect the supplied site assumptions and independently verify changes to engineering inputs. A saved report may predate geometry edits.
- Rebuild the model inventory with `python scripts/check_models.py`. Inspect the raw, uncentered bounds first. Run `python scripts/render_reviews.py qa_artifacts` for per-model reports and contact sheets. For a strict single-model exit status use `python qa_gate.py public/projects/<slug>/model.glb --out-dir qa_artifacts/<slug>`.
- Run `python scripts/upgrade_catalog_and_leaderboard.py` to refresh catalog metadata and scores. Review the resulting changes. The scorer in `agents/` is read-only. The public ranking uses stored checks. A warning or failure leaves a design unranked. The challenge rubric in BENCHMARK.md is a separate research target.
- Follow the release checks above before distributing a copy. The utility catalog lives in `public/pods/`. Each supported shelter needs both a compatibility entry and an attachment point.

## Data boundaries

The material scope switch compares the supplied shell allowance with all rows in the supplied bill of materials. A single schedule can contain allowances. No assumption of a completed or habitable building follows from its total. See `src/lib/materials.ts` for the explicitly reconciled Ocotillo split. `src/lib/planner.ts` applies the contingency once to materials and adds fixed costs afterwards. The budget screens use base prices. Project-specific price factors are optional scenarios. Module prices remain separate.

The public review contains geometry findings. The quantities, grades, part mappings, original guides, supplier data and historical field claims require independent review. Site suitability, local rules and engineering approval are outside the scope of this release. The original project description is retained for historical reference in `docs/archive/`.

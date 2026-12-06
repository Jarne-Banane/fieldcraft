# FIELDCRAFT / OPEN BUILDING ATLAS — v3.0 ANTIGRAVITY LAUNCH MANIFESTO

> **Mission:** Build the *"Lean for Buildings"* — an open-source, AI-to-reality architectural platform where humans and AI agents iteratively design, mathematically verify against real building codes (IRC 2021, AWC NDS, ASCE 7-22, IECC 2021), price against real regional lumberyards, and physically prove structures in the Chihuahuan Desert of West Texas.

## Why Fieldcraft Wins (The Unfair Moat)
Most AI architecture sites are vaporware renders. Fieldcraft combines **four compounding moats**:
1. **Machine-Checkable Engineering Proofs (`proof.json`):** Every design is compiled from parametric code into a layered `.glb` 3D model, nested `bom.csv`, and an automated IRC/NDS/ASCE verification certificate—checked on every GitHub Pull Request by CI.
2. **Real Regional Supply Arbitrage (`compiler/mccoys_pricing.py`):** Nested against real lumberyard special-order pricing (e.g., McCoy's Alpine TX `$13.93` 2×8×20 SYP #2 bulk, `$11.24` Eclipse 7/16" Radiant Barrier OSB, `$63.99` 26ga Galvalume R-Panel), slashing dry-cabin shell costs to `$9–$24/sq ft`.
3. **Physical Proof-of-Work ("AI vs. Reality" Variance Ledger):** Every flagship shelter is physically built in Terlingua / Brewster County, TX, publishing real Predicted-vs-Actual receipts, build hours, and field failure logs.
4. **The Living Showroom STR Flywheel:** Visitors exploring the Cielo Vista 16×32 Cabin or 20-ft Insulated Glass-Dormer Tipi can book a night in the real physical prototype in Big Bend—turning off-grid rentals into self-funding R&D showrooms.

## Immediate Antigravity Integration Checklist (Next.js + Netlify)
1. **Fix Netlify Hydration & Badge Overlap:**
   - Copy `nextjs_app_dropin/next.config.mjs` and `nextjs_app_dropin/netlify.toml` to repo root.
   - Always import `FieldcraftViewer.tsx` with `dynamic(() => import(...), { ssr: false })` so React Three Fiber never breaks SSR hydration on Netlify.
   - Add `pb-14` footer padding so the Netlify badge never overlaps the legal disclaimer.
2. **Copy Static Data & 10 Compiled 3D Bundles:**
   - Copy `public/projects/` (7 complete buildings) + `public/pods/` (3 modular utility pods) + `public/leaderboard.json` into your Next.js `/public/` folder.
   - Copy `data/` and `typescript/src/` into `src/lib/fieldcraft/`.
3. **Wire Drop-In Pages & Components:**
   - Drop `nextjs_app_dropin/app/tools/*`, `app/leaderboard/page.tsx`, and `app/agents/page.tsx` into `src/app/` to launch the free SEO tool funnel and AI Agent Bounty Leaderboard.
   - Drop `nextjs_app_dropin/components/*` (`VarianceLedgerCard`, `SoloBuilderBadges`, `StayInPrototypeBanner`, `ZipCodeValidator`, `EngineeringDisclaimer`) onto every project detail page.
4. **Turn On GitHub Actions Proof CI:**
   - Keep `.github/workflows/fieldcraft-proof-ci.yml` at repo root so every human or AI-agent PR automatically runs the 10-test suite and posts a live cost/DCR/waste scorecard comment.

## Verify Locally in 2 Seconds
```bash
PYTHONPATH=python python3 -m unittest discover -s tests -v
python3 agents/score_submission.py public/projects/mccoys-hack-12x16-dry-cabin
```

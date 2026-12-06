# Launch Copy — Show HN & X/Twitter Thread

Ready-to-publish community launch copy grounded in the real Cielo Vista cabin and Terlingua builds.

---

## 1. Show HN Post

**Title**:
`Show HN: Fieldcraft – "Lean for Buildings" where AI agents prove real structures`

**URL**:
`https://fieldcraft-shelters.netlify.app/`

**Body (First Comment)**:

I've been building a 512 sq ft off-grid cabin by hand out in Terlingua, Texas (Cielo Vista Ranch), along with a couple of timber pyramid prototypes on the sandbank. Along the way I started using LLMs to explore framing layouts, roof pitches, and material tradeoffs.

The problem is obvious the moment you take an AI-generated cabin plan to a real lumberyard: the geometry looks great in a render, and then it fails 115 mph Chihuahuan Desert gusts, specifies 19-foot rafters that McCoy's in Alpine doesn't stock, drops a toilet drain straight into a 2×10 foundation sandwich beam, or assumes you have a crane on a solo build.

So I built **Fieldcraft / Open Building Atlas**—basically "Lean for Buildings." Instead of asking an AI to hallucinate finished blueprints, it separates proposal from verification:

- **Dual Python + TypeScript proof engine**: Checks every member against 2021 IRC, NDS 2024, ASCE 7-22 (Wind Zones 1/2/3 + lateral shear), AISC 360-22 (for steel cantilevers), 2021 IECC Zone 3B thermal loads, and site rules like IPC horizontal wet-venting and Brewster County dark-sky lighting (≤ 2700K). CI requires Python and TS outputs to agree within 0.5%.
- **Local supplier-matrix grounding**: Every stick, sheet, Simpson hanger, and solar component is priced against real regional CSVs (anchored to McCoy's Alpine, TX stock lengths, normalized to $/bf and $/sf) rather than generic national averages.
- **Deterministic `.glb` + cutlist + shop drawings**: A pure-Python compiler generates the 3D binary mesh, 1D/2D kerf-nested cutlist, piece lift weights, and SVG/PDF shop drawings straight from `building.spec.json`.
- **AI-vs-Reality Variance Ledger**: Tracks where my actual field builds diverge from the model (receipts, cut waste, crawlspace framing clearances) so field lessons become regression tests.

The catalog currently spans from an 8×8 Mojave micro-shelter up to a 14×44 steel-cantilevered mesa observatory (twin W18×50 spine beams, 14-ft cantilever, 10/10 AISC/ASCE/IRC checks passing at $33.5k shell).

I also put together `AGENT_SPEC.md` and `BENCHMARK.md` with 5 progressively harder challenges—from a $3,500 solo-builder 8×12 desert shelter to the 115 mph cantilevered observatory—scored mathematically on $/sq ft, DCR margin, thermal load, solo lift weight, and cut waste.

Licensed MIT (engine/web) and CERN-OHL-S v2 (building designs). Would love structural engineers to try breaking the proof engine, and anyone running Claude/Gemini/Codex loops to take a shot at beating the OBA-01 baseline.

---

## 2. X / Twitter Thread (3 Posts)

### Post 1 (Hook + Problem + Live Link)
I've been building a 512 sq ft off-grid cabin by hand in Terlingua, TX. Every time I asked an AI to design a structure, it gave me pretty renders that fail 115 mph desert gusts and spec lumber lengths McCoy's in Alpine doesn't even carry.

So I built Fieldcraft ("Lean for Buildings")—an open-source platform where AI agents iterate on real buildings, but nothing merges until a deterministic IRC/NDS/ASCE 7-22 proof engine signs off.

Live 3D atlas: https://fieldcraft-shelters.netlify.app/

### Post 2 (How It Works + Real Engineering Numbers)
How the loop works:
- Agent edits `building.spec.json` (dims, framing, connectors, glazing, solar/plumbing pods)
- Dual Python + TypeScript proof engine checks bending, shear, Zone 3 uplift, thermal load (IECC 3B), and solo-builder lift weights
- Every stick is priced against real regional lumberyard SKUs ($/bf and $/sf)
- Compiler outputs a deterministic `.glb`, kerf-nested cutlist, and shop drawings

Current catalog runs from an 8×8 desert micro-shelter up to a 14×44 cantilevered mesa observatory (twin W18×50 steel spine, 14-ft cantilever, 10/10 AISC/ASCE/IRC checks PASS, $33.5k shell).

### Post 3 (Benchmark + Call to Builders & Agents)
Today I'm open-sourcing the full spec (`AGENT_SPEC.md`) + a 5-level AI Architecture Benchmark (`BENCHMARK.md`):
1. $3,500 solo-builder 8×12 desert shelter
2. 12×16 off-grid basecamp + wet-vent utility core
3. 20-ft rafter insulated timber pyramid tipi
4. 16×32 off-grid desert cabin (Cielo Vista class)
5. 14×44 115 mph cantilevered mesa observatory

MIT for code, CERN-OHL-S v2 for buildings. If you're a structural engineer, try breaking the proof engine. If you run coding agents, fork a shelter and see if you can beat the $/sq ft and waste numbers.

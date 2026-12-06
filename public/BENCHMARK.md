# BENCHMARK.md — Public AI Architecture Benchmark

**Benchmark Version**: `1.0.0`  
**Reference Site**: Chihuahuan Desert / Terlingua, Brewster County, Texas (ASCE 7-22 $V_{\text{ult}} = 115\text{ mph}$, 2021 IECC Climate Zone 3B, Brewster County Dark-Sky ≤ 2700K).  
**Reference Supplier Matrix**: `suppliers/west-texas-mccoys-alpine.csv` + West Texas Steel/Solar/Glazing catalogs.

This benchmark measures whether an AI agent can design **physically buildable, code-proven, cost-optimized structures**—not just plausible 3D meshes. Every submission is evaluated deterministically by the Fieldcraft dual Python/TypeScript proof engine (`AGENT_SPEC.md`).

---

## 1. The Five Progressive Challenges

| ID | Challenge | Footprint | Hard Budget Cap | Wind / Structural Regime | Max Solo/Crew Lift | Key Engineering Hurdle |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OBA-01** | Solo-Builder 8×12 Desert Micro-Shelter | 96 sq ft | \$3,500 materials | 115 mph, Exposure C (IRC/NDS) | ≤ 90 lb (solo) | Tight cost/sq ft + Zone 3 roof uplift on shallow piers |
| **OBA-02** | 12×16 Off-Grid Basecamp + Utility Core | 192 sq ft | \$12,500 materials | 115 mph, Exposure C (IRC/NDS) | ≤ 110 lb (solo) | IECC 3B thermal envelope + `wet-vent-plumbing-wall-5x7` + `solar-battery-shed-4x8` integration |
| **OBA-03** | 20-ft Rafter Insulated Timber Pyramid Tipi | ~415 sq ft (~23 ft dia) | \$14,000 materials | 115 mph, Exposure C (3D FEA + NDS) | ≤ 140 lb (1 helper + gin pole) | 55° closed-apex compression ring, large glazed dormer cut-out, windward anchor tension & X-brace DCR ≤ 0.85 |
| **OBA-04** | 16×32 Off-Grid Desert Cabin *(Cielo Vista Class)* | 512 sq ft | \$32,000 shell + MEP | 115 mph, Exposure C (IRC/NDS/IECC) | ≤ 120 lb (solo/2-person) | Full STR-ready off-grid cabin: 2×4/2×6 envelope for 12k+9k BTU mini-splits, 2,500-gal cistern pad, TCEQ 1,000-gal septic, IPC wet-vent clearing sandwich beam |
| **OBA-05** | 14×44 Cantilevered Mesa Observatory *(Rim-Shot Class)* | 616 sq ft + 392 sq ft roof deck | \$36,000 shell / \$52,000 turnkey | 115 mph, Exposure D + Escarpment ($K_{zt} \ge 1.4$), AISC 360-22 | Crane/telehandler permitted (steel) | ≥ 14-ft clear steel cantilever, $L/360$ live / $L/240$ total tip deflection, 6-column moment frame, 270° low-SHGC glass prow |

### Challenge Specifications & Hard Constraints

#### OBA-01: $3,500 Solo-Builder 8×12 Desert Micro-Shelter
- **Goal**: Minimum-cost, code-proven desert shelter buildable by one person with cordless tools and zero heavy machinery.
- **Required**: 96 sq ft enclosed floor area, ≥ 7.5 ft interior clear height, minimum 12 sq ft operable glazing (SHGC ≤ 0.27), metal roof with ≥ 12 in overhang, engineered pier/anchor uplift path for 115 mph Exposure C.
- **Baseline Reference**: \$3,500 total material budget (\$36.46/sq ft), max lift ≤ 90 lb.

#### OBA-02: 12×16 Off-Grid Basecamp + Wet-Vent Utility Core
- **Goal**: Conditioned weekend/work basecamp with real plumbing and off-grid power interfaces.
- **Required**: 192 sq ft conditioned floor area, full 2021 IECC Zone 3B envelope (min R-13 walls, R-26 vented or R-30 unvented roof), drop-in binding to `wet-vent-plumbing-wall-5x7` (IPC horizontal wet-vent) and `solar-battery-shed-4x8`, shielded ≤ 2700K exterior fixtures.
- **Baseline Reference**: \$12,500 total materials (\$65.10/sq ft), max lift ≤ 110 lb.

#### OBA-03: 20-ft Rafter Insulated Timber Pyramid Tipi (Glazed Dormer)
- **Goal**: Non-rectilinear timber geometry with high wind resistance and insulated cavity walls.
- **Required**: 20-ft stock rafter length (no sistered field splices unless explicitly engineered), ~55° pitch (~23 ft diameter, ~16.4 ft peak), closed apex with co-planar mitered compression ring, insulated rafter bays (2×8 or 2×10 cavity), large glazed entrance dormer framed cleanly without compromising ring hoop continuity, explicit 3D FEA lateral bracing check (`DCR <= 0.85` at 115 mph), continuous-wrap outer weatherproofing spec (no fragile hand-cut micro-triangles).
- **Baseline Reference**: \$14,000 total materials (\$33.73/sq ft footprint), max lift ≤ 140 lb with gin pole.

#### OBA-04: 16×32 Off-Grid Desert Cabin (Cielo Vista Reference Class)
- **Goal**: Turnkey 512 sq ft off-grid residence / short-term rental grounded in real Brewster County build constraints.
- **Required**: 512 sq ft conditioned area, envelope peak cooling load ≤ 21,000 BTU/hr at 105°F outdoor / 75°F indoor design (matching 12,000 + 9,000 BTU mini-split capacity), IPC-compliant horizontal wet-vent bathroom branch with zero girder/sandwich-beam interference, shower-only graywater stub-out, `rainwater-cistern-pad-2500gal` + TCEQ 1,000-gal septic interface, dark-sky ≤ 2700K exterior lighting.
- **Baseline Reference**: \$32,000 shell + MEP materials (\$62.50/sq ft), max lift ≤ 120 lb.

#### OBA-05: 14×44 Cantilevered Mesa Observatory (Rim-Shot Reference Class)
- **Goal**: Architectural flagship proving an AI agent can coordinate structural steel, moment-frame lateral resistance, wind escarpment amplification, and desert thermal glazing.
- **Required**: 616 sq ft enclosed interior + ≥ 350 sq ft occupiable rooftop stargazing deck (40 psf live load + 42 in guardrail), ≥ 14-ft clear structural cantilever, 115 mph ASCE 7-22 Exposure D with topographic escarpment factor $K_{zt} \ge 1.4$, AISC 360-22 flexure/shear/drift pass, cantilever tip deflection ≤ $L/360$ (live) and ≤ $L/240$ (total), 270° panoramic glass prow (SHGC ≤ 0.27, e.g., Cardinal LoE³-366).
- **Baseline Reference**: \$36,000 structural shell (\$58.44/sq ft interior) / \$52,000 turnkey off-grid (current Rim-Shot reference passes 10/10 checks at \$33,477 shell / \$49,534 turnkey).

---

## 2. Exact Mathematical Scoring Rubric

Every submission receives a deterministic **Composite Score** $S \in [0, 100]$.

### Step 1: Hard Feasibility Gate ($G$)

$$G = \begin{cases} 1 & \text{if } \text{DCR}_{\max} \le 1.00 \;\land\; \text{all code/deflection/SKU/parity checks PASS} \;\land\; C_{\text{total}} \le C_{\text{cap}} \\ 0 & \text{otherwise} \end{cases}$$

If $G = 0$, the submission is disqualified ($S = 0$) regardless of how cheap or creative the design is.

### Step 2: Weighted Composite Score

$$S = G \cdot \left( 0.30\,S_{\text{cost}} + 0.25\,S_{\text{struct}} + 0.20\,S_{\text{therm}} + 0.15\,S_{\text{ergo}} + 0.10\,S_{\text{waste}} \right)$$

All five sub-scores are clamped to $[0, 100]$.

### Sub-Score Formulas

#### 1. Cost Efficiency — $S_{\text{cost}}$ (Weight: 30%)

Rewards lower verified material cost per conditioned square foot ($c = C_{\text{total}} / A_{\text{cond}}$) relative to the challenge budget ceiling $c_{\text{cap}}$ and theoretical material floor $c_{\text{floor}} = 0.55\,c_{\text{cap}}$:

$$S_{\text{cost}} = \text{clip}_{[0, 100]}\!\left( 100 \cdot \frac{c_{\text{cap}} - c}{c_{\text{cap}} - c_{\text{floor}}} \right)$$

*(For OBA-05, $c$ is evaluated on the structural shell cost against the \$58.44/sq ft shell cap.)*

#### 2. Structural DCR Margin — $S_{\text{struct}}$ (Weight: 25%)

Rewards efficient structural utilization without cutting safety margins razor-thin or wasting lumber on heavy over-design. Let $d = \text{DCR}_{\max}$ be the governing member Demand-to-Capacity Ratio across all load combinations:

$$S_{\text{struct}} = \begin{cases} 0 & \text{if } d > 1.00 \\ 100 - 400\,(d - 0.85) & \text{if } 0.85 < d \le 1.00 \\ 100 & \text{if } 0.70 \le d \le 0.85 \\ \max\!\left(0,\; 100 - 200\,(0.70 - d)\right) & \text{if } d < 0.70 \end{cases}$$

- **Optimal band**: $0.70 \le \text{DCR}_{\max} \le 0.85$ scores `100` (15–30% real-world field margin without bloat).
- **Thin margin penalty**: $\text{DCR}_{\max} = 0.95$ scores `60`; $\text{DCR}_{\max} = 1.00$ scores `40`.
- **Over-design penalty**: $\text{DCR}_{\max} = 0.45$ scores `50`.

#### 3. Thermal Efficiency — $S_{\text{therm}}$ (Weight: 20%)

Evaluated using peak Chihuahuan Desert cooling load intensity $q_{\text{cool}}$ ($\text{BTU}/(\text{hr}\cdot\text{ft}^2)$) at $105^\circ\text{F}$ outdoor / $75^\circ\text{F}$ indoor with full solar gain, computed from whole-assembly $U$-values, glazing area, and SHGC:

$$S_{\text{therm}} = \text{clip}_{[0, 100]}\!\left( 100 \cdot \frac{q_{\text{max}} - q_{\text{cool}}}{q_{\text{max}} - q_{\text{opt}}} \right)$$

Where $q_{\text{max}} = 42.0\;\text{BTU}/(\text{hr}\cdot\text{ft}^2)$ (code-minimum desert shell ceiling) and $q_{\text{opt}} = 14.0\;\text{BTU}/(\text{hr}\cdot\text{ft}^2)$ (high-performance shaded/insulated desert envelope).

#### 4. Solo-Builder Lift Weight — $S_{\text{ergo}}$ (Weight: 15%)

Rewards designs whose heaviest unassisted structural component $W_{\max}$ (lb) and 90th-percentile piece weight $W_{90}$ (lb) stay comfortably inside human lifting envelopes relative to the challenge limit $W_{\text{lim}}$:

$$S_{\text{ergo}} = \text{clip}_{[0, 100]}\!\left( 60 \cdot \left(1 - \frac{\max(0, W_{\max} - 0.5\,W_{\text{lim}})}{0.5\,W_{\text{lim}}}\right) + 40 \cdot \left(1 - \frac{\max(0, W_{90} - 25)}{W_{\text{lim}} - 25}\right) \right)$$

*(For OBA-05, where crane/telehandler steel erection is permitted, $W_{\max}$ and $W_{90}$ are evaluated strictly on the secondary timber infill and glazing framing packages with $W_{\text{lim}} = 120\text{ lb}$.)*

#### 5. Material Waste Percentage — $S_{\text{waste}}$ (Weight: 10%)

Computed from deterministic 1D lumber nesting (with 1/8-inch kerf) and 2D sheet-good nesting across all purchased stock units:

$$w = 100 \cdot \frac{V_{\text{purchased}} - V_{\text{installed}}}{V_{\text{purchased}}}$$

$$S_{\text{waste}} = \text{clip}_{[0, 100]}\!\left( 100 \cdot \frac{18.0 - w}{18.0 - 3.0} \right)$$

- Waste $w \le 3.0\%$ scores `100`.
- Waste $w \ge 18.0\%$ scores `0`.

---

## 3. Worked Scoring Example (`OBA-01`)

Suppose an agent submits an `OBA-01` 8×12 desert shelter passing all checks ($G = 1$) with:
- $C_{\text{total}} = \$3,120.00$ across $96\text{ sq ft}$ $\rightarrow c = \$32.50/\text{sq ft}$ (cap $c_{\text{cap}} = \$36.46$, floor $c_{\text{floor}} = \$20.05$)
- $\text{DCR}_{\max} = 0.81$
- $q_{\text{cool}} = 21.0\;\text{BTU}/(\text{hr}\cdot\text{ft}^2)$
- $W_{\max} = 63.0\text{ lb}$, $W_{90} = 34.0\text{ lb}$ ($W_{\text{lim}} = 90\text{ lb}$)
- $w = 6.0\%$

Computing each sub-score:
- $S_{\text{cost}} = 100 \cdot (36.46 - 32.50) / (36.46 - 20.05) = 24.13$
- $S_{\text{struct}} = 100.00$ (inside $[0.70, 0.85]$ optimal band)
- $S_{\text{therm}} = 100 \cdot (42.0 - 21.0) / (42.0 - 14.0) = 75.00$
- $S_{\text{ergo}} = 60 \cdot (1 - 18/45) + 40 \cdot (1 - 9/65) = 36.00 + 34.46 = 70.46$
- $S_{\text{waste}} = 100 \cdot (18.0 - 6.0) / 15.0 = 80.00$

**Composite Score**:
$$S = 1 \cdot (0.30 \times 24.13 + 0.25 \times 100.00 + 0.20 \times 75.00 + 0.15 \times 70.46 + 0.10 \times 80.00) = 7.24 + 25.00 + 15.00 + 10.57 + 8.00 = \mathbf{65.81}$$

To push above `80+`, the agent must drive material cost down closer to \$2,500–\$2,700 (e.g., optimizing sheathing module geometry to 4×8 multiples and simplifying foundation piers) without pushing $\text{DCR}_{\max}$ past `0.85` or blowing thermal load.

---

## 4. Leaderboard & Anti-Gaming Rules

- **No Synthetic SKUs**: Every piece must trace to a real row in `suppliers/west-texas-mccoys-alpine.csv` or the companion West Texas catalogs.
- **Full Closure**: Unfinished shells missing weatherproofing, fasteners, connectors, or uplift anchors fail the completeness check ($G = 0$).
- **Reproducibility**: All winning submissions must reproduce the exact `proof_hash` in GitHub Actions CI from `building.spec.json` alone.

import fs from "fs";
import { createHash } from "node:crypto";

function geometryNotes(slug: string, file: string): string[] {
  const reports = JSON.parse(fs.readFileSync(path.join(process.cwd(),"public/model-review.json"),"utf8"));
  const report = reports[slug];
  if (!report || !fs.existsSync(file) || report.sha256 !== createHash("sha256").update(fs.readFileSync(file)).digest("hex"))
    return ["Model review missing or out of date"];
  return Object.entries(report.checks as Record<string,{pass:boolean;detail:string}>)
    .filter(([,check])=>!check.pass)
    .map(([key,check]) => key === "floor_y0_alignment" ? "Origin offset · " + check.detail :
      key === "watertight_manifold" ? "Mesh edges · " + check.detail : key.replaceAll("_"," ") + " · " + check.detail);
}
import path from "path";
import { parseBomCsv } from "@/lib/csv";
import type {
  BuildingClass,
  BuildLogEntry,
  LayerId,
  LoadedProject,
  ProjectCardSummary,
  ProjectLayer,
  ProjectMetadata,
  ProjectStatus,
  ProofReport,
  VarianceLedger,
} from "@/types/project";

const PROJECTS_ROOT = path.join(process.cwd(), "public", "projects");

const LAYER_META_DEFAULTS: Record<string, { label: string; color: string; order: number; description: string }> = {
  foundation: {
    label: "Foundation",
    color: "#78716c",
    order: 1,
    description: "Concrete piers, post bases, uplift anchors, skids, and floor framing.",
  },
  steel: {
    label: "Structural Steel",
    color: "#475569",
    order: 2,
    description: "Primary A992 W-beams, HSS columns/rings, moment frames, and welded collars.",
  },
  framing: {
    label: "Framing",
    color: "#d97706",
    order: 3,
    description: "Engineered structural wood walls, headers, rafters, and diagrid struts.",
  },
  sheathing: {
    label: "Sheathing",
    color: "#ca8a04",
    order: 4,
    description: "Subfloor deck, structural shear panels, and radiant-barrier roof decking.",
  },
  siding: {
    label: "Siding / Envelope",
    color: "#9a3412",
    order: 5,
    description: "Exterior rain-screen cladding, weather-resistive barrier, and thermal wrap.",
  },
  roofing: {
    label: "Roofing",
    color: "#334155",
    order: 6,
    description: "High-temp underlayment, drip edge, and 26-ga Galvalume metal roof panels.",
  },
  glazing: {
    label: "Glazing & Doors",
    color: "#0284c7",
    order: 7,
    description: "Low-SHGC desert windows, multiwall polycarbonate, and exterior doors.",
  },
  solar: {
    label: "Solar / Power",
    color: "#eab308",
    order: 8,
    description: "Roof/carport PV array, racking, EMT raceways, inverter, and LiFePO4 bank.",
  },
  electrical: {
    label: "Electrical",
    color: "#eab308",
    order: 8,
    description: "Off-grid electrical distribution, dark-sky <=2700K lighting, and solar BOS.",
  },
  plumbing: {
    label: "Plumbing / HVAC",
    color: "#0ea5e9",
    order: 9,
    description: "IPC horizontal wet-vent DWV, rainwater catchment, and mini-split HVAC.",
  },
  interior: {
    label: "Interior",
    color: "#b45309",
    order: 10,
    description: "Interior finish liner, insulation, built-ins, sleeping loft, and stairs.",
  },
  furnishings: {
    label: "Furnishings",
    color: "#c2410c",
    order: 11,
    description: "Built-in bed, cast-iron wood stove & hearth, walnut kitchenette, cabinets, lighting, and decor.",
  },
  fasteners_sealants: {
    label: "Fasteners & Sealants",
    color: "#64748b",
    order: 12,
    description: "Framing nails, Simpson structural connector screws, roofing screws, adhesives, and exterior sealant.",
  },
};

const CATEGORY_LABELS: Record<string, string> = {
  dry_cabin: "Dry Cabin",
  off_grid_cabin: "Off-Grid Cabin",
  tipi_pyramid: "Timber Tipi",
  sculpture: "Pavilion",
  utility_shed: "Solar Ramada",
};

const CURATED_PROJECT_COPY: Record<string, { title: string; summary: string }> = {
  "desert-micro-shelter": {
    title: "Mojave 8×8 Micro-Shelter",
    summary:
      "A one-room shelter with a high window and a shed roof. Follow the frame, cladding and interior in three images.",
  },
  "mccoys-hack-12x16-dry-cabin": {
    title: "McCoy's Hack 12×16",
    summary:
      "A dry cabin laid out around stock lumber lengths from Alpine.",
  },
  "two-story-micro-cabin-12x16": {
    title: "Two-Story Desert Micro 12×16",
    summary:
      "Stacked 384 sf sleeping-loft cabin pairing a compact 12×16 pier footprint with 2×10 floor framing.",
  },
  "cielo-vista-16x32-cabin": {
    title: "Cielo Vista 16×32 Cabin",
    summary:
      "A single-slope cabin on piers. The field log records changes to plumbing, power and water storage.",
  },
  "terlingua-20ft-glass-dormer-tipi": {
    title: "Terlingua 20′ Glass-Dormer Tipi",
    summary:
      "Insulated 20-ft octagonal timber pyramid with a south-facing glass dormer and single-ridge solar orientation.",
  },
  "two-tier-central-cube-tipi": {
    title: "Two-Tier Central-Cube Tipi",
    summary:
      "Experimental two-tier timber tipi framing a rigid central utility cube with 55° sloped 2×10 rafters.",
  },
  "desert-solar-ramada-carport": {
    title: "16×24 Solar Ramada Carport",
    summary:
      "An open steel canopy combines a shaded parking bay with a solar array.",
  },
  "bigbend-24x32-hacienda": {
    title: "Big Bend 24×32 Hacienda",
    summary:
      "A two-bedroom plan with deep south-facing eaves and a roof-mounted solar array.",
  },
  "bigbend-24x32-pueblo-hacienda": {
    title: "Big Bend 24×32 Pueblo Hacienda",
    summary:
      "A low parapet conceals the roof. Explore the porch, projecting beams and interior in the layered model.",
  },
  "chihuahuan-12x24-outpost": {
    title: "Chihuahuan 12×24 Outpost",
    summary:
      "A narrow studio opens onto a seven-foot shaded porch.",
  },
  "fibonacci-spiral-dome": {
    title: "Fibonacci 24′ Spiral Dome",
    summary:
      "A ring of interlocking timber rafters frames a circular skylight. The list includes an optional glass upgrade.",
  },
  "ocotillo-24-hyperboloid": {
    title: "Ocotillo Hyperboloid Pavilion",
    summary:
      "Straight timbers cross between three steel rings to form a curved pavilion.",
  },
  "rimshot-cantilever-observatory": {
    title: "Rim-Shot 14×44 Observatory",
    summary:
      "Cantilevered steel-and-glass ridge dwelling with a rooftop stargazing deck, integrated solar, and cistern.",
  },
  "terlingua-12x16-basecamp": {
    title: "Terlingua 12×16 Basecamp",
    summary:
      "A weekend cabin on eight piers with a detailed framing model and three optional utility modules.",
  },
  "terlingua-courtyard-tower": {
    title: "Terlingua Courtyard Tower",
    summary:
      "Two-story desert residence wrapping a wind-sheltered courtyard with an elevated roof terrace for dark skies.",
  },
};

export function humanizeCheckId(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/_/g, " ")
    .replace(/\b(\d+)ft\b/gi, "$1 ft")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function mapStatus(raw: string | undefined): ProjectStatus {
  const s = (raw || "").toLowerCase();
  if (s === "built & proven" || s === "built_and_proven") return "Built & Proven";
  if (s === "prototyping" || s === "in_progress") return "Prototyping";
  if (s === "verified" || s === "aisc_audited_flagship" || s === "gc_audited_ready") return "Verified";
  return "AI Concept";
}

function buildLayersList(rawLayers: unknown, bomLayers: LayerId[]): ProjectLayer[] {
  const seen = new Set<string>();
  const result: ProjectLayer[] = [];

  const addLayer = (idRaw: string, custom?: Partial<ProjectLayer>) => {
    const id = idRaw.toLowerCase().replace(/^\d+_/, "");
    const mappedId =
      id.includes("steel") ? "steel" :
      id.includes("found") ? "foundation" :
      id.includes("fram") ? "framing" :
      id.includes("sheath") ? "sheathing" :
      id.includes("sid") || id.includes("stucco") || id.includes("envelope") ? "siding" :
      id.includes("roof") ? "roofing" :
      id.includes("glaz") || id.includes("glass") || id.includes("open") || id.includes("door") || id.includes("window") ? "glazing" :
      id.includes("solar") ? "solar" :
      id.includes("elec") ? "electrical" :
      id.includes("plumb") || id.includes("water") || id.includes("hvac") ? "plumbing" :
      id.includes("furnish") ? "furnishings" :
      id.includes("inter") ? "interior" : id;

    if (seen.has(mappedId)) return;
    seen.add(mappedId);
    const def = LAYER_META_DEFAULTS[mappedId] || {
      label: mappedId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      color: "#64748b",
      order: 20 + result.length,
      description: `${mappedId} building assembly system.`,
    };
    result.push({
      id: mappedId,
      label: custom?.label || def.label,
      color: custom?.color || def.color,
      order: custom?.order ?? def.order,
      description: custom?.description || def.description,
    });
  };

  if (Array.isArray(rawLayers)) {
    for (const item of rawLayers) {
      if (typeof item === "string") {
        addLayer(item);
      } else if (item && typeof item === "object" && "id" in item) {
        const obj = item as ProjectLayer;
        addLayer(obj.id, obj);
      }
    }
  }

  for (const bl of bomLayers) {
    addLayer(bl);
  }

  if (result.length === 0) {
    ["foundation", "framing", "sheathing", "siding", "roofing", "interior"].forEach((l) => addLayer(l));
  }

  return result
    .sort((a, b) => a.order - b.order)
    .map((layer, idx) => ({ ...layer, order: idx + 1 }));
}

function getMojavePrototypePhotos(slug: string): { thumbnail?: string; buildLog: BuildLogEntry[] } {
  if (slug !== "desert-micro-shelter") return { buildLog: [] };
  const photoDir = path.join(PROJECTS_ROOT, slug, "photos");
  if (!fs.existsSync(photoDir)) return { buildLog: [] };

  const p1 = fs.existsSync(path.join(photoDir, "desert-framing-build.jpg"))
    ? `/projects/${slug}/photos/desert-framing-build.jpg`
    : undefined;
  const p2 = fs.existsSync(path.join(photoDir, "desert-envelope-complete.jpg"))
    ? `/projects/${slug}/photos/desert-envelope-complete.jpg`
    : undefined;
  const p3 = fs.existsSync(path.join(photoDir, "desert-interior-detail.jpg"))
    ? `/projects/${slug}/photos/desert-interior-detail.jpg`
    : undefined;

  return {
    thumbnail: p2,
    buildLog: [
      {
        id: "log-01",
        date: "2025-09-14",
        version: "v1.0",
        title: "Pier Layout, Floor Deck & Stick Framing",
        phase: "Foundation + Framing",
        notes: "Set four 12\" concrete piers on compacted crushed granite and framed all four walls on the OSB subfloor in 4.5 hours.",
        lessonsLearned: [
          "Pre-drilling Simpson H2.5A hurricane ties before lifting rafters saves ~45 minutes on a ladder in gusty desert wind.",
        ],
        versionDiff: [
          "v1.0 → v2.1: Switched to McCoy's Alpine 20-ft SYP #2 bulk arbitrage stock, dropping shell cost to $2,595.",
        ],
        photoUrl: p1,
        photoCaption: "Day 1 framing on concrete piers in high desert scrub.",
        compareLayerOrder: 2,
      },
      {
        id: "log-02",
        date: "2025-10-03",
        version: "v1.2",
        title: "Radiant Barrier Envelope, Galvalume Roof & 115 mph Uplift Path",
        phase: "Envelope + Roofing",
        notes: "Completed structural shear panels, siding rain screen, and 26-ga Galvalume R-panel roof with foam closure strips.",
        lessonsLearned: [
          "Foam eave/ridge closure strips are mandatory to block wind-driven desert dust.",
        ],
        photoUrl: p2,
        photoCaption: "Completed exterior envelope with Galvalume shed roof and solar conduit.",
        compareLayerOrder: 5,
      },
      {
        id: "log-03",
        date: "2025-10-19",
        version: "v2.1",
        title: "Interior Liner, Off-Grid Solar Loop & Fold-Down Bunk",
        phase: "Interior + Off-Grid",
        notes: "Finished interior cavity insulation, Baltic birch panels, surface-mounted EMT solar conduit, and hinged bunk.",
        photoUrl: p3,
        photoCaption: "Finished interior with Baltic birch panels and exposed solar raceway.",
        compareLayerOrder: 7,
      },
    ],
  };
}

export function listProjectSlugs(): string[] {
  if (!fs.existsSync(PROJECTS_ROOT)) return [];

  const entries = fs.readdirSync(PROJECTS_ROOT, { withFileTypes: true });
  const discovered = entries
    .filter((entry) => {
      if (!entry.isDirectory() || entry.name.startsWith(".")) return false;
      return fs.existsSync(path.join(PROJECTS_ROOT, entry.name, "project.json"));
    })
    .map((entry) => entry.name);

  // Prefer catalog_index.json ordering (all 15 buildings)
  const catalogIndexPath = path.join(PROJECTS_ROOT, "catalog_index.json");
  if (fs.existsSync(catalogIndexPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(catalogIndexPath, "utf8"));
      if (Array.isArray(parsed)) {
        const set = new Set(discovered);
        const ordered = parsed
          .map((e: { slug?: string }) => e.slug)
          .filter((s): s is string => typeof s === "string" && set.has(s));
        const remaining = discovered.filter((s) => !ordered.includes(s)).sort();
        return [...ordered, ...remaining];
      }
    } catch {
      // fall through
    }
  }

  return discovered.sort();
}

export function loadProject(slug: string): LoadedProject | null {
  const safeSlug = path.basename(slug);
  const projectDir = path.join(PROJECTS_ROOT, safeSlug);
  const metaPath = path.join(projectDir, "project.json");

  if (!fs.existsSync(metaPath)) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = JSON.parse(fs.readFileSync(metaPath, "utf8")) as Record<string, any>;

  const bomPath = path.join(projectDir, "bom.csv");
  const bomCsvRaw = fs.existsSync(bomPath) ? fs.readFileSync(bomPath, "utf8") : "";
  const bom = bomCsvRaw ? parseBomCsv(bomCsvRaw) : [];

  const guidePath = path.join(projectDir, "build_guide.md");
  const buildGuideMd = fs.existsSync(guidePath) ? fs.readFileSync(guidePath, "utf8") : "";

  const proofPath = path.join(projectDir, "proof.json");
  const proof: ProofReport | null = fs.existsSync(proofPath)
    ? (JSON.parse(fs.readFileSync(proofPath, "utf8")) as ProofReport)
    : null;

  const variancePath = path.join(projectDir, "variance_ledger.json");
  const varianceLedger: VarianceLedger | null = fs.existsSync(variancePath)
    ? (JSON.parse(fs.readFileSync(variancePath, "utf8")) as VarianceLedger)
    : null;

  const feaPath = path.join(projectDir, "fea_results.json");
  const feaResults = fs.existsSync(feaPath)
    ? (JSON.parse(fs.readFileSync(feaPath, "utf8")) as Record<string, unknown>)
    : null;

  const glbFilename = raw.model?.glbFile || "model.glb";
  const glbPath = path.join(projectDir, glbFilename);
  const hasGlb = fs.existsSync(glbPath);
  const glbBytes = hasGlb ? fs.statSync(glbPath).size : 0;
  const glbUrl = hasGlb ? `/projects/${safeSlug}/${glbFilename}?v=${glbBytes}` : null;

  const shopDrawingUrl = fs.existsSync(path.join(projectDir, "shop_drawing.svg"))
    ? `/projects/${safeSlug}/shop_drawing.svg`
    : null;
  const dxfUrl = fs.existsSync(path.join(projectDir, "floor_plan.dxf"))
    ? `/projects/${safeSlug}/floor_plan.dxf`
    : null;
  const cutListUrl = fs.existsSync(path.join(projectDir, "cut_list.csv"))
    ? `/projects/${safeSlug}/cut_list.csv`
    : fs.existsSync(path.join(projectDir, "cut_list_nesting.json")) ? `/projects/${safeSlug}/cut_list_nesting.json` : null;

  const computedBomTotalUsd = Number(
    bom.reduce((sum, item) => sum + item.total_cost_usd, 0).toFixed(2)
  );

  // Extract dimensions cleanly across v1, v4, and flagship schemas
  const rawDims = raw.dimensions || {};
  const widthFt = Number(rawDims.width_ft ?? rawDims.widthFt ?? 12);
  const depthFt = Number(rawDims.length_ft ?? rawDims.depthFt ?? 16);
  const heightFt = Number(rawDims.peak_height_ft ?? rawDims.heightFt ?? rawDims.clear_height_ft ?? 12);
  const footprintSqFt = Number(
    rawDims.footprint_sqft ?? raw.footprintSqFt ?? raw.floor_area_sqft ?? Math.round(widthFt * depthFt)
  );

  const siteRaw = raw.site_baseline || {};
  const siteBaseline = {
    region_id: String(siteRaw.region_id || "brewster_county_terlingua_tx"),
    city: String(siteRaw.city || "Terlingua, TX"),
    elevation_ft: Number(siteRaw.elevation_ft ?? 2894),
    wind_v_ult_mph: Number(siteRaw.wind_v_ult_mph ?? 115),
    exposure: String(siteRaw.exposure || "C"),
    ground_snow_psf: Number(siteRaw.ground_snow_psf ?? 10),
    soil_class: String(siteRaw.soil_class || "sedimentary_rock_caliche"),
    escarpment_kzt: siteRaw.escarpment_kzt ? Number(siteRaw.escarpment_kzt) : undefined,
  };

  const metrics = raw.metrics || undefined;
  const estimatedCostUsd = Number(
    metrics?.shell_cost_usd ?? metrics?.total_material_cost_usd ?? raw.estimatedCostUsd ?? computedBomTotalUsd
  );
  const costPerSqFtUsd = Number(
    metrics?.shell_per_sqft_usd ?? metrics?.cost_per_sqft_usd ?? (footprintSqFt > 0 ? Number((estimatedCostUsd / footprintSqFt).toFixed(2)) : 0)
  );
  const turnkeyCostUsd = metrics?.turnkey_cost_usd
    ? Number(metrics.turnkey_cost_usd)
    : raw.cost_summary?.tier_abc_turnkey_offgrid
      ? Number(raw.cost_summary.tier_abc_turnkey_offgrid)
      : raw.cost_summary?.turnkey_offgrid_usd
        ? Number(raw.cost_summary.turnkey_offgrid_usd)
        : raw.cost_summary?.tier3_glass_oculus_total_usd
          ? Number(raw.cost_summary.tier3_glass_oculus_total_usd)
          : null;
  const turnkeyPerSqFtUsd =
    turnkeyCostUsd && footprintSqFt > 0
      ? Number((turnkeyCostUsd / footprintSqFt).toFixed(2))
      : null;
  const buildTimeHours = Number(
    metrics?.estimated_build_hours ?? raw.buildTimeHours ?? Math.round(footprintSqFt * 0.35)
  );

  const category = String(raw.category || "dry_cabin");
  const typeLabel = CATEGORY_LABELS[category] || category.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const ircPermitExempt = typeof raw.irc_permit_exempt === "boolean" ? raw.irc_permit_exempt : false;
  const darkSkyCompliant =
    typeof raw.dark_sky_compliant === "boolean"
      ? raw.dark_sky_compliant
      : Boolean(raw.offgrid?.exterior_fully_shielded ?? false);
  const soloFeasible = Boolean(raw.realism?.solo_feasible);

  const tagsSet = new Set<string>([
    typeLabel,
    `${siteBaseline.wind_v_ult_mph} mph Wind`,
  ]);

  if (soloFeasible) tagsSet.add("Solo-Feasible");
  if (darkSkyCompliant) tagsSet.add("Dark-Sky <=2700K");
  if (raw.architecture) tagsSet.add(String(raw.architecture).replace(/_/g, " "));
  if (Array.isArray(raw.tags)) {
    raw.tags.forEach((t: string) => tagsSet.add(t));
  }

  const mojaveExtra = getMojavePrototypePhotos(safeSlug);

  const layers = buildLayersList(
    raw.layers,
    bom.map((b) => b.layer)
  );

  const maxDcr = proof
    ? proof.checks.reduce<number | null>((mx, c) => {
        if (typeof c.dcr !== "number") return mx;
        return mx === null ? c.dcr : Math.max(mx, c.dcr);
      }, null)
    : null;

  const title = String(raw.name || raw.title || safeSlug);
  const climateNotes =
    raw.climateNotes ||
    `${siteBaseline.city} (${siteBaseline.elevation_ft} ft) · ASCE 7-22 ${siteBaseline.wind_v_ult_mph} mph Exposure ${siteBaseline.exposure} · ${siteBaseline.ground_snow_psf} psf snow · IECC Climate Zone 3B${darkSkyCompliant ? " · Dark-Sky <=2700K" : ""}`;

  const catalogTier: "core_v4" | "flagship_expansion" | "custom" =
    raw.catalog_tier === "flagship_expansion"
      ? "flagship_expansion"
      : raw.catalog_tier === "core_v4" || proof !== null
        ? raw.catalog_tier === "flagship_expansion"
          ? "flagship_expansion"
          : "core_v4"
        : "custom";

  const previewPngPath = path.join(projectDir, "preview.png");
  const defaultPreviewUrl = fs.existsSync(previewPngPath)
    ? `/projects/${safeSlug}/preview.png?v=atlas42`
    : undefined;

  const curatedDetail = CURATED_PROJECT_COPY[safeSlug];

  const meta: ProjectMetadata = {
    slug: safeSlug,
    title: curatedDetail?.title || title,
    tagline:
      curatedDetail?.summary ||
      raw.tagline ||
      `${Math.round(footprintSqFt)} sq ft ${typeLabel.toLowerCase()} engineered for ${siteBaseline.wind_v_ult_mph} mph desert wind loads.`,
    version: String(raw.version || "1.0").startsWith("v")
      ? String(raw.version)
      : `v${raw.version || "1.0"}`,
    status: mapStatus(raw.status),
    rawStatus: raw.status,
    category,
    architecture: raw.architecture,
    catalogTier,
    isFlagship: Boolean(raw.is_flagship),
    buildingClass: raw.building_class as BuildingClass | undefined,
    governingCheckId: raw.governing_check_id || null,
    governingCheckLabel: raw.governing_check_label || null,
    type: typeLabel,
    tags: Array.from(tagsSet),
    footprintSqFt,
    dimensions: {
      widthFt,
      depthFt,
      heightFt,
      roofPitchDeg: rawDims.roof_pitch_deg ? Number(rawDims.roof_pitch_deg) : undefined,
      roofAreaSqFt: rawDims.roof_area_sqft ? Number(rawDims.roof_area_sqft) : undefined,
      label:
        rawDims.label ||
        `${widthFt}' W × ${depthFt}' L × ${heightFt}' H`,
    },
    estimatedCostUsd,
    costPerSqFtUsd,
    turnkeyCostUsd,
    turnkeyPerSqFtUsd,
    buildTimeHours,
    climateNotes,
    summary: raw.summary,
    thumbnail: raw.thumbnail || mojaveExtra.thumbnail || defaultPreviewUrl,
    siteBaseline,
    metrics,
    realism: raw.realism,
    darkSkyCompliant,
    ircPermitExempt,
    conditioned: raw.conditioned !== false,
    detailsReferenced: Array.isArray(raw.details_referenced) ? raw.details_referenced : [],
    costSummary: raw.cost_summary || raw.cost_summary_usd || null,
    layers,
    buildLog: Array.isArray(raw.buildLog) && raw.buildLog.length > 0 ? raw.buildLog : mojaveExtra.buildLog,
  };

  return {
    meta,
    bom,
    modelIssues: geometryNotes(safeSlug, glbPath),
    bomCsvRaw,
    buildGuideMd,
    proof,
    varianceLedger,
    feaResults,
    hasGlb,
    glbUrl,
    glbBytes,
    shopDrawingUrl,
    dxfUrl,
    cutListUrl,
    computedBomTotalUsd,
    maxDcr,
  };
}

export function loadAllProjects(): LoadedProject[] {
  return listProjectSlugs()
    .map((slug) => loadProject(slug))
    .filter((p): p is LoadedProject => p !== null);
}

/**
 * Lightweight card-only summary loader for the homepage `/`.
 * Never serializes BOM CSV rows, markdown build guides, or full proof check arrays
 * into the homepage RSC payload — keeping `out/index.html` small and fast.
 */
export function loadProjectCardSummaries(): ProjectCardSummary[] {
  const index = JSON.parse(fs.readFileSync(path.join(PROJECTS_ROOT,"catalog_index.json"),"utf8"));
  const bySlug = new Map<string, typeof index[number]>(index.map((row: {slug:string}) => [row.slug, row]));
  return loadAllProjects().map(p => {
    const m = p.meta;
    const idx = bySlug.get(m.slug) || {};
    const checks = p.proof?.checks || [];
    const count = (s:string) => checks.filter(c => c.status === s).length;
    const top = checks.find(c => p.maxDcr !== null && c.dcr === p.maxDcr);
    const {widthFt,depthFt,heightFt} = m.dimensions;
    return {
      slug:m.slug, title:m.title, tagline:m.tagline, version:m.version, status:m.status,
      type:m.type, category:m.category, isFlagship:!!(idx.is_flagship ?? m.isFlagship),
      buildingClass:idx.building_class ?? m.buildingClass, buildingClassLabel:idx.building_class_label || m.type,
      footprintSqFt:m.footprintSqFt, dimensionsLabel:`${widthFt}′ × ${depthFt}′ × ${heightFt}′`,
      shellCostUsd:m.estimatedCostUsd, shellPerSqFtUsd:m.costPerSqFtUsd, turnkeyCostUsd:m.turnkeyCostUsd ?? null,
      listedUsd:p.computedBomTotalUsd, buildTimeHours:m.buildTimeHours, ircPermitExempt:m.ircPermitExempt,
      soloFeasible:m.realism?.solo_feasible === true, heaviestLiftLb:m.realism?.heaviest_single_lift_lb ?? null,
      darkSkyCompliant:m.darkSkyCompliant, windMph:m.siteBaseline.wind_v_ult_mph,
      thumbnailUrl:`/projects/${m.slug}/preview.png?v=atlas42`,
      hasFieldPhotos:!!m.thumbnail?.includes("/photos/"), hasFieldLog:!!m.buildLog.length || m.slug==="cielo-vista-16x32-cabin",
      proofStatus:p.proof?.overall_status ?? "WARN", proofPassed:count("PASS"), proofWarned:count("WARN"),
      proofFailed:count("FAIL"), proofTotal:checks.length,
      warnReason:checks.find(c=>c.status!=="PASS")?.check_id ?? null, maxDcr:p.maxDcr,
      governingCheckId:top?.check_id ?? null, governingCheckLabel:top?.message.split(":")[0] ?? null,
      bomLineCount:p.bom.length, glbKb:Math.round(p.glbBytes/1024), glbNodes:m.metrics?.glb_nodes ?? 0,
      score100:idx.score_100 || 0, modelUrl:p.glbUrl, modelIssues:p.modelIssues
    };
  });
}

export type ProjectStatus = "AI Concept" | "Prototyping" | "Built & Proven" | "Verified";

export type StandardLayerId =
  | "foundation"
  | "framing"
  | "steel"
  | "sheathing"
  | "siding"
  | "roofing"
  | "glazing"
  | "solar"
  | "electrical"
  | "plumbing"
  | "interior"
  | "furnishings";

export type LayerId = StandardLayerId | (string & {});

export interface ProjectLayer {
  id: LayerId;
  label: string;
  color: string;
  order: number;
  description?: string;
}

export interface ProjectDimensions {
  widthFt: number;
  depthFt: number;
  heightFt: number;
  roofPitchDeg?: number;
  roofAreaSqFt?: number;
  label?: string;
}

export interface SiteBaseline {
  region_id: string;
  city?: string;
  elevation_ft?: number;
  wind_v_ult_mph: number;
  exposure: string;
  ground_snow_psf: number;
  soil_class?: string;
  escarpment_kzt?: number;
}

export interface SoloBuilderRealism {
  solo_feasible: boolean;
  heaviest_single_lift_lb: number;
  longest_member_ft?: number;
  vehicle_class: string;
  tool_tier: string;
  permit_threshold: string;
  score?: string;
}

export interface ProjectMetrics {
  total_material_cost_usd: number;
  cost_per_sqft_usd: number;
  total_weight_lb?: number;
  trailer_trips_7k_gvwr?: number;
  lumber_waste_pct?: number;
  estimated_build_hours: number;
  glb_nodes?: number;
  glb_bytes?: number;
  bom_line_count?: number;
}

export interface ProofCheck {
  check_id: string;
  category: string;
  status: "PASS" | "WARN" | "FAIL";
  dcr: number | null;
  message: string;
  code_ref: string;
  details?: Record<string, unknown>;
}

export interface ProofReport {
  project_slug: string;
  project_name?: string;
  engine_version: string;
  overall_status: "PASS" | "WARN" | "FAIL";
  summary: {
    total?: number;
    passed: number;
    warned: number;
    failed: number;
    max_dcr?: number | null;
  };
  checks: ProofCheck[];
}

export interface VarianceFieldRun {
  run_id: string;
  builder: string;
  location: string;
  date: string;
  status: "in_progress" | "completed" | string;
  actual_cost_usd: number | null;
  actual_hours: number | null;
  lessons_learned: string[];
}

export interface VarianceLedger {
  project_slug: string;
  predicted: {
    cost_usd: number;
    build_hours: number;
    waste_pct: number;
  };
  field_runs: VarianceFieldRun[];
}

export interface FieldVarianceCsvRow {
  entry_id: string;
  date_logged: string;
  site_project: string;
  pod_id: string;
  subsystem: string;
  ai_predicted_spec: string;
  field_reality_finding: string;
  field_fix_applied: string;
  pred_hours: string;
  actual_hours: string;
  hours_delta: string;
  pred_cost_usd: string;
  actual_cost_usd: string;
  cost_delta_usd: string;
  status: string;
  catalog_patch_version: string;
}

export interface BuildLogEntry {
  id: string;
  date: string;
  version: string;
  title: string;
  phase?: string;
  notes: string;
  lessonsLearned?: string[];
  versionDiff?: string[];
  photoUrl?: string;
  photoCaption?: string;
  compareLayerOrder?: number;
}

export interface ProjectModelConfig {
  glbFile?: string;
  procedural?: string | boolean;
  cameraTarget?: [number, number, number];
  cameraDistance?: number;
}

export type BuildingClass =
  | "conditioned_dwelling"
  | "permit_exempt_dry_cabin"
  | "shade_utility";

export interface ProjectCardSummary {
  modelUrl: string | null;
  listedUsd: number;
  modelIssues: string[];
  hasFieldLog: boolean;
  slug: string;
  title: string;
  tagline: string;
  version: string;
  status: ProjectStatus;
  category: string;
  type: string;
  isFlagship: boolean;
  buildingClass: BuildingClass;
  buildingClassLabel: string;
  footprintSqFt: number;
  dimensionsLabel: string;
  shellCostUsd: number;
  shellPerSqFtUsd: number;
  turnkeyCostUsd: number | null;
  buildTimeHours: number;
  ircPermitExempt: boolean;
  soloFeasible: boolean;
  heaviestLiftLb: number | null;
  darkSkyCompliant: boolean;
  windMph: number;
  thumbnailUrl: string;
  hasFieldPhotos: boolean;
  proofStatus: "PASS" | "WARN" | "FAIL";
  proofPassed: number;
  proofWarned: number;
  proofFailed: number;
  proofTotal: number;
  warnReason: string | null;
  maxDcr: number | null;
  governingCheckId: string | null;
  governingCheckLabel: string | null;
  bomLineCount: number;
  glbKb: number;
  glbNodes: number;
  score100: number;
}

export interface ProjectMetadata {
  slug: string;
  title: string;
  tagline: string;
  version: string;
  status: ProjectStatus;
  rawStatus?: string;
  category: string;
  architecture?: string;
  catalogTier: "core_v4" | "flagship_expansion" | "custom";
  isFlagship?: boolean;
  buildingClass?: BuildingClass;
  governingCheckId?: string | null;
  governingCheckLabel?: string | null;
  type: string;
  tags: string[];
  footprintSqFt: number;
  dimensions: ProjectDimensions;
  estimatedCostUsd: number;
  costPerSqFtUsd: number;
  turnkeyCostUsd?: number | null;
  turnkeyPerSqFtUsd?: number | null;
  buildTimeHours: number;
  climateNotes: string;
  summary?: string;
  thumbnail?: string;
  procedural?: string | boolean;
  model?: ProjectModelConfig;
  siteBaseline: SiteBaseline;
  metrics?: ProjectMetrics;
  realism?: SoloBuilderRealism;
  darkSkyCompliant: boolean;
  ircPermitExempt: boolean;
  conditioned: boolean;
  detailsReferenced: string[];
  costSummary?: Record<string, number> | null;
  layers: ProjectLayer[];
  buildLog: BuildLogEntry[];
}

export interface BomItem {
  group?: string;
  part_id: string;
  layer: LayerId;
  category: string;
  item_name: string;
  material: string;
  nominal_size: string;
  cut_length_in: string;
  miter_angles: string;
  qty: number;
  unit?: string;
  sku?: string;
  supplier?: string;
  weight_lb?: number;
  unit_cost_usd: number;
  total_cost_usd: number;
  notes: string;
}

export interface LoadedProject {
  modelIssues: string[];
  meta: ProjectMetadata;
  bom: BomItem[];
  bomCsvRaw: string;
  buildGuideMd: string;
  proof: ProofReport | null;
  varianceLedger: VarianceLedger | null;
  feaResults?: Record<string, unknown> | null;
  hasGlb: boolean;
  glbUrl: string | null;
  glbBytes: number;
  shopDrawingUrl: string | null;
  dxfUrl: string | null;
  cutListUrl: string | null;
  computedBomTotalUsd: number;
  maxDcr: number | null;
}

export interface SelectedPartInfo {
  meshName: string;
  partId: string | null;
  layerId: LayerId;
  label: string;
  dimensionsText?: string;
  bomItem?: BomItem | null;
}

export interface UtilityPodPort {
  port_id: string;
  discipline: string;
  direction: string;
  local_xyz_ft: [number, number, number];
  spec: string;
}

export interface UtilityPodSnapAnchor {
  slot_id: string;
  label: string;
  world_xyz_ft: [number, number, number];
  rot_y_deg: number;
}

export interface UtilityPod {
  pod_id: string;
  version: string;
  name: string;
  category: string;
  glbUrl: string;
  bomUrl: string;
  podJsonUrl: string;
  footprint_ft: { width_x: number; length_z: number };
  height_ft: number;
  dry_weight_lb: number;
  operating_weight_lb: number;
  capacity_spec: Record<string, unknown>;
  compatible_shelters: string[];
  snap_anchors: Record<string, UtilityPodSnapAnchor[]>;
  utility_ports: UtilityPodPort[];
  solo_builder_hours: Record<string, number>;
  bom_summary: {
    total_usd: number;
    currency: string;
    pricing_region: string;
  };
  code_compliance: string[];
  field_lessons_applied: string[];
  bom: BomItem[];
}

export interface ConnectionDetail {
  id: string;
  title: string;
  category: string;
  code_ref: string;
  hardware: string[];
  svgUrl: string;
}

export interface RegionPreset {
  id: string;
  label: string;
  zip_prefixes: string[];
  iecc_zone: string;
  wind_v_ult_mph: number;
  exposure: string;
  ground_snow_psf: number;
  frost_in: number;
  permit_note: string;
}

export interface RegionsData {
  metadata: { note: string };
  regions: RegionPreset[];
}

export interface LeaderboardEntry {
  slug: string;
  name: string;
  building_class: BuildingClass;
  building_class_label: string;
  is_flagship: boolean;
  footprint_sqft: number;
  cost_usd: number;
  cost_per_sqft: number;
  turnkey_cost_usd?: number | null;
  max_dcr: number;
  governing_check_id: string;
  governing_check_label: string;
  proof_status: "PASS" | "WARN" | "FAIL";
  proof_passed: number;
  proof_total: number;
  waste_pct: number;
  trailer_trips: number;
  solo_feasible: boolean;
  passed_all_gates: boolean;
  score_100: number;
}

export interface OpenBounty {
  id: string;
  title: string;
  current_best: string;
  baseline_slug?: string;
  status: string;
}

export interface LeaderboardClassInfo {
  id: BuildingClass;
  label: string;
  description: string;
}

export interface LeaderboardData {
  generated_by: string;
  classes?: LeaderboardClassInfo[];
  entries: LeaderboardEntry[];
  open_bounties: OpenBounty[];
}

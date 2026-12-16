import type { BomItem, LayerId, ProjectLayer } from "@/types/project";

export type ViewMode = "solid" | "xray" | "exploded";
export type CameraPreset = "isometric" | "front" | "side" | "top" | "interior";

export const STANDARD_LAYER_IDS: LayerId[] = [
  "foundation",
  "steel",
  "framing",
  "sheathing",
  "siding",
  "roofing",
  "glazing",
  "solar",
  "electrical",
  "plumbing",
  "interior",
  "furnishings",
];

/** Outer envelope layers made translucent in X-Ray mode to expose framing/steel/MEP inside */
export const XRAY_TRANSLUCENT_LAYERS = new Set<string>([
  "sheathing",
  "siding",
  "roofing",
]);

export function getExplodeOffset(
  layerId: string,
  layerOrder?: number,
  scaleUnit = 1.0
): [number, number, number] {
  const s = scaleUnit;
  switch (layerId) {
    case "foundation":
      return [0, -0.35 * s, 0];
    case "steel":
      return [0, 0.1 * s, 0];
    case "framing":
      return [0, 0.0, 0];
    case "plumbing":
      return [0, 0.25 * s, 0];
    case "furnishings":
      return [0, 0.35 * s, 0];
    case "interior":
      return [0, 0.45 * s, 0];
    case "sheathing":
      return [0, 0.72 * s, 0];
    case "siding":
      return [0, 1.05 * s, 0];
    case "glazing":
      return [0, 1.25 * s, 0];
    case "roofing":
      return [0, 1.55 * s, 0];
    case "solar":
    case "electrical":
      return [0, 1.85 * s, 0];
    default: {
      const idx = typeof layerOrder === "number" ? layerOrder - 2 : 1;
      return [0, idx * 0.35 * s, 0];
    }
  }
}

function matchLayerFromTokenString(
  raw: string,
  candidates: LayerId[]
): LayerId | null {
  const s = raw.toLowerCase().trim();
  if (!s) return null;

  // Check explicit furnishings first so "interior_furnishings" never falls into "interior"
  if (s.includes("furnish")) return "furnishings";

  for (const id of candidates) {
    if (
      s === id ||
      s.startsWith(`${id}_`) ||
      s.startsWith(`${id}-`) ||
      s.includes(`_${id}`)
    ) {
      return id;
    }
  }

  // Semantic matching for detailed flagship & pod GLBs
  if (
    s.includes("roof") ||
    s.includes("standing_seam") ||
    s.includes("galvalume") ||
    s.includes("shingle") ||
    s.includes("parapet_cap")
  ) {
    return "roofing";
  }
  if (
    s.includes("solar") ||
    s.includes("pv_") ||
    s.includes("panel_pv") ||
    s.includes("inverter") ||
    s.includes("battery") ||
    s.includes("emt")
  ) {
    return "solar";
  }
  if (
    s.includes("glass") ||
    s.includes("glaz") ||
    s.includes("window") ||
    s.includes("door") ||
    s.includes("open") ||
    s.includes("polycarb") ||
    s.includes("oculus")
  ) {
    return "glazing";
  }
  if (
    s.includes("steel") ||
    s.includes("w18") ||
    s.includes("hss") ||
    s.includes("hoop") ||
    s.includes("collar") ||
    s.includes("mast")
  ) {
    return "steel";
  }
  if (
    s.includes("pier") ||
    s.includes("found") ||
    s.includes("concrete") ||
    s.includes("caliche") ||
    s.includes("pad") ||
    s.includes("footing")
  ) {
    return "foundation";
  }
  if (
    s.includes("sheath") ||
    s.includes("osb") ||
    s.includes("deck") ||
    s.includes("subfloor")
  ) {
    return "sheathing";
  }
  if (
    s.includes("siding") ||
    s.includes("cladd") ||
    s.includes("cedar") ||
    s.includes("stucco") ||
    s.includes("adobe") ||
    s.includes("corrugated_wall")
  ) {
    return "siding";
  }
  if (
    s.includes("plumb") ||
    s.includes("pipe") ||
    s.includes("tank") ||
    s.includes("cistern") ||
    s.includes("tub") ||
    s.includes("dwv") ||
    s.includes("drain")
  ) {
    return "plumbing";
  }
  if (
    s.includes("interior") ||
    s.includes("glow") ||
    s.includes("bunk") ||
    s.includes("loft") ||
    s.includes("stair") ||
    s.includes("birch")
  ) {
    return "interior";
  }
  if (
    s.includes("stud") ||
    s.includes("rafter") ||
    s.includes("joist") ||
    s.includes("beam") ||
    s.includes("diagrid") ||
    s.includes("strut") ||
    s.includes("frame") ||
    s.includes("framing") ||
    s.includes("timber") ||
    s.includes("wood")
  ) {
    return "framing";
  }

  return null;
}

/**
 * Extracts standardized layer ID from node/mesh name, glTF userData, or material name.
 * Matches node/mesh name first before falling back to materialName so shared trim/metal materials
 * inside multi-primitive nodes never hijack a primitive into the wrong structural layer.
 */
export function inferLayerFromObject(
  name: string,
  userDataLayer?: string,
  materialName?: string,
  knownLayers?: ProjectLayer[]
): LayerId | null {
  if (userDataLayer) {
    return userDataLayer.toLowerCase() as LayerId;
  }

  const candidates = knownLayers?.length
    ? knownLayers.map((l) => l.id.toLowerCase())
    : STANDARD_LAYER_IDS;

  const fromName = matchLayerFromTokenString(name || "", candidates);
  if (fromName) return fromName;

  if (materialName) {
    const fromMat = matchLayerFromTokenString(materialName, candidates);
    if (fromMat) return fromMat;
  }

  return null;
}

export function extractPartIdFromMeshName(
  meshName: string,
  bom: BomItem[]
): string | null {
  if (!meshName) return null;
  const upper = meshName.toUpperCase();
  for (const item of bom) {
    const pid = item.part_id.toUpperCase();
    if (pid && pid.length >= 3 && upper.includes(pid)) {
      return item.part_id;
    }
  }
  return null;
}

export function findMatchingBomItem(
  meshName: string,
  layerId: LayerId,
  bom: BomItem[],
  explicitPartId?: string | null
): BomItem | null {
  if (explicitPartId) {
    const exact = bom.find(
      (b) => b.part_id.toLowerCase() === explicitPartId.toLowerCase()
    );
    if (exact) return exact;
  }

  const embeddedId = extractPartIdFromMeshName(meshName, bom);
  if (embeddedId) {
    const byId = bom.find(
      (b) => b.part_id.toLowerCase() === embeddedId.toLowerCase()
    );
    if (byId) return byId;
  }

  const layerItems = bom.filter(
    (b) => b.layer.toLowerCase() === layerId.toLowerCase()
  );
  if (layerItems.length === 0) return null;

  const tokens = meshName
    .toLowerCase()
    .split(/[_\-\s]+/)
    .filter((t) => t.length > 2 && t !== layerId.toLowerCase());

  let bestItem: BomItem | null = null;
  let bestScore = 0;

  for (const item of layerItems) {
    const hay = `${item.item_name} ${item.category} ${item.material} ${item.sku || ""}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (hay.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestItem;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export function formatCurrencyExact(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function humanizeCheckId(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/_/g, " ")
    .replace(/\b(\d+)ft\b/gi, "$1 ft")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const CAMERA_PRESET_LABELS: Record<CameraPreset, string> = {
  isometric: "Isometric",
  front: "Front",
  side: "Side",
  top: "Top",
  interior: "Interior",
};

// Some exports group the whole building in one node. These materials identify
// different assemblies depending on which project exported the mesh.
export function modelLayer(slug: string, node: string, material: string, explicit?: string): LayerId {
  if (explicit) return explicit.toLowerCase();
  if (material === "pbr_galv") return slug === "chihuahuan-12x24-outpost" ? "roofing" : "siding";
  if (material === "pbr_charcoal") return slug === "bigbend-24x32-hacienda" ? "roofing" : "siding";
  if (material === "steel_black" && slug !== "rimshot-cantilever-observatory") return "glazing";
  if (material === "floor_concrete") return "sheathing";
  if (material === "linen_warm" || material === "brass_accent") return "furnishings";
  if (material === "timber_ceiling" || material === "timber_deck") return "roofing";
  if (node.toLowerCase().includes("floor_and_roof")) return "sheathing";
  if (/^(hardware_locks|oculus_curb|roof_sheathing)/i.test(node)) return "roofing";
  return inferLayerFromObject(node, undefined, material) ?? "framing";
}

export function frontDirection(slug: string) {
  return ["terlingua-12x16-basecamp","terlingua-courtyard-tower","rimshot-cantilever-observatory"].includes(slug) ? 1 : -1;
}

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

/**
 * Extracts standardized layer ID from node/mesh name, glTF userData, or material name.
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

  const combined = `${name || ""} ${materialName || ""}`.toLowerCase();
  if (!combined.trim()) return null;

  const candidates = knownLayers?.length
    ? knownLayers.map((l) => l.id.toLowerCase())
    : STANDARD_LAYER_IDS;

  for (const id of candidates) {
    if (
      combined === id ||
      combined.startsWith(`${id}_`) ||
      combined.startsWith(`${id}-`) ||
      combined.includes(`_${id}`)
    ) {
      return id;
    }
  }

  // Semantic fallback for detailed flagship & pod GLBs
  if (combined.includes("roof") || combined.includes("standing_seam") || combined.includes("galvalume") || combined.includes("shingle") || combined.includes("parapet_cap")) return "roofing";
  if (combined.includes("solar") || combined.includes("pv_") || combined.includes("panel_pv") || combined.includes("inverter") || combined.includes("battery") || combined.includes("emt")) return "solar";
  if (combined.includes("glass") || combined.includes("glaz") || combined.includes("window") || combined.includes("polycarb") || combined.includes("oculus")) return "glazing";
  if (combined.includes("steel") || combined.includes("w18") || combined.includes("hss") || combined.includes("hoop") || combined.includes("collar") || combined.includes("mast")) return "steel";
  if (combined.includes("pier") || combined.includes("found") || combined.includes("concrete") || combined.includes("caliche") || combined.includes("pad") || combined.includes("footing")) return "foundation";
  if (combined.includes("sheath") || combined.includes("osb") || combined.includes("deck") || combined.includes("subfloor")) return "sheathing";
  if (combined.includes("siding") || combined.includes("cladd") || combined.includes("cedar") || combined.includes("stucco") || combined.includes("adobe") || combined.includes("corrugated_wall")) return "siding";
  if (combined.includes("plumb") || combined.includes("pipe") || combined.includes("tank") || combined.includes("cistern") || combined.includes("tub") || combined.includes("dwv") || combined.includes("drain")) return "plumbing";
  if (combined.includes("interior") || combined.includes("glow") || combined.includes("bunk") || combined.includes("loft") || combined.includes("stair") || combined.includes("birch")) return "interior";
  if (combined.includes("stud") || combined.includes("rafter") || combined.includes("joist") || combined.includes("beam") || combined.includes("diagrid") || combined.includes("strut") || combined.includes("frame") || combined.includes("timber") || combined.includes("wood")) return "framing";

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
  if (layerItems.length === 0) return bom[0] || null;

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

  return bestItem || layerItems[0];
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

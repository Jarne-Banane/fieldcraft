import type { BomItem, FieldVarianceCsvRow, LayerId } from "@/types/project";

/**
 * RFC-4180 compliant CSV parser for bom.csv & variance ledgers.
 */
export function parseCsvRows(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const text = raw.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);

  return rows;
}

function toNumber(value: string | undefined): number {
  if (!value) return 0;
  const cleaned = value.replace(/[$,\s]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function normalizeLayer(rawLayer: string, fallbackCategory: string): LayerId {
  const s = (rawLayer || fallbackCategory || "framing").toLowerCase();
  if (s.includes("found") || s.includes("pier") || s.includes("pad") || s.includes("concrete")) return "foundation";
  if (s.includes("steel") || s.includes("chassis") || /\bring(s)?\b/.test(s)) return "steel";
  if (s.includes("fram") || s.includes("stud") || s.includes("rafter") || s.includes("joist") || s.includes("diagrid")) return "framing";
  if (s.includes("sheath") || s.includes("subfloor") || s.includes("deck")) return "sheathing";
  if (s.includes("sid") || s.includes("envelope") || s.includes("cladd") || s.includes("stucco")) return "siding";
  if (s.includes("roof")) return "roofing";
  if (s.includes("glaz") || s.includes("window") || s.includes("glass") || s.includes("door") || s.includes("open")) return "glazing";
  if (s.includes("solar") || s.includes("pv")) return "solar";
  if (s.includes("elec") || s.includes("power") || s.includes("battery") || s.includes("inverter")) return "electrical";
  if (s.includes("plumb") || s.includes("water") || s.includes("dwv") || s.includes("cistern") || s.includes("hvac")) return "plumbing";
  if (s.includes("furnish")) return "furnishings";
  if (s.includes("inter") || s.includes("insul") || s.includes("finish") || s.includes("bunk")) return "interior";
  return s.replace(/^\d+_/, "") as LayerId;
}

/**
 * Multi-schema BOM CSV parser supporting:
 *  - Original Fieldcraft spec (`part_id,layer,category,item_name,...`)
 *  - Platform v4.0 compiled BOMs (`line_id,layer,sku,supplier,price_source,name,qty,unit,unit_cost_usd,total_cost_usd,weight_lb,field_note`)
 *  - Terlingua / Big Bend / Rim-Shot / Fibonacci Dome BOMs (`group/tier,layer,sku,product_name/item,qty,unit,unit_price_usd,total_price_usd/extended_usd,...`)
 */
export function parseBomCsv(raw: string): BomItem[] {
  const rows = parseCsvRows(raw);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const firstIdx = (...names: string[]) => {
    for (const n of names) {
      const i = headers.indexOf(n);
      if (i >= 0) return i;
    }
    return -1;
  };

  const idxPartId = firstIdx("part_id", "line_id", "id");
  const idxLayer = firstIdx("layer");
  const idxGroup = firstIdx("group", "tier");
  const idxCategory = firstIdx("category", "group", "tier");
  const idxItemName = firstIdx("item_name", "product_name", "name", "item", "description");
  const idxMaterial = firstIdx("material", "supplier", "stock_tier");
  const idxNominal = firstIdx("nominal_size", "unit", "sku");
  const idxCutLen = firstIdx("cut_length_in", "cut_length_ft");
  const idxMiter = firstIdx("miter_angles");
  const idxQty = firstIdx("qty", "quantity");
  const idxUnit = firstIdx("unit");
  const idxSku = firstIdx("sku");
  const idxSupplier = firstIdx("supplier", "vendor", "price_source", "stock_tier");
  const idxWeight = firstIdx("weight_lb", "piece_weight_lb");
  const idxUnitCost = firstIdx("unit_cost_usd", "unit_price_usd", "unit_cost");
  const idxTotalCost = firstIdx("total_cost_usd", "total_price_usd", "extended_usd", "ext_price_usd", "total");
  const idxNotes = firstIdx("notes", "field_note", "availability", "normalized_rate");

  const items: BomItem[] = [];
  const seen = new Set<string>();

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    const get = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx] : "");

    const itemName = get(idxItemName);
    const rawPartId = get(idxPartId);
    const sku = get(idxSku);
    if (!rawPartId && !itemName && !sku) continue;

    // Skip trailing BOM summary rows (e.g. "TOTAL,solar-battery-shed-4x8 Landed Material Subtotal,,,")
    if (
      /^total\b/i.test(rawPartId) ||
      /^total\b/i.test(sku) ||
      /^total\b/i.test(get(idxCategory)) ||
      /landed material subtotal/i.test(itemName)
    ) {
      continue;
    }

    const qty = get(idxQty) === "" ? 1 : toNumber(get(idxQty));
    const unitCost = toNumber(get(idxUnitCost));
    const parsedTotal = toNumber(get(idxTotalCost));
    const totalCost = get(idxTotalCost).trim() !== "" ? parsedTotal : Number((qty * unitCost).toFixed(2));
    const category = get(idxCategory) || get(idxLayer) || "General";
    const layer = normalizeLayer(get(idxLayer), category);
    const baseId = rawPartId || (sku ? sku : `${layer.slice(0, 3).toUpperCase()}-${String(r).padStart(2, "0")}`);

    let partId = baseId;
    for (let suffix = 2; seen.has(partId); suffix++) partId = baseId + "-" + suffix;
    seen.add(partId);
    items.push({
      group: get(idxGroup) || undefined,
      part_id: partId,
      layer,
      category,
      item_name: itemName || sku || partId,
      material: get(idxMaterial) || get(idxSupplier) || category,
      nominal_size: get(idxNominal) || get(idxUnit) || "ea",
      cut_length_in: headers[idxCutLen] === "cut_length_ft" && get(idxCutLen) ? String(toNumber(get(idxCutLen)) * 12) : get(idxCutLen),
      miter_angles: get(idxMiter),
      qty: get(idxQty) === "" ? 1 : qty,
      unit: get(idxUnit) || "ea",
      sku: sku || undefined,
      supplier: get(idxSupplier) || undefined,
      weight_lb: idxWeight >= 0 ? toNumber(get(idxWeight)) : undefined,
      unit_cost_usd: unitCost,
      total_cost_usd: totalCost,
      notes: get(idxNotes),
    });
  }

  return items;
}

export function parseVarianceLedgerCsv(raw: string): FieldVarianceCsvRow[] {
  const rows = parseCsvRows(raw);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const out: FieldVarianceCsvRow[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] || "";
    });
    if (!obj.entry_id) continue;
    out.push(obj as unknown as FieldVarianceCsvRow);
  }
  return out;
}

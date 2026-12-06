import fs from "fs";
import path from "path";
import { parseBomCsv, parseCsvRows, parseVarianceLedgerCsv } from "@/lib/csv";
import type {
  ConnectionDetail,
  FieldVarianceCsvRow,
  LeaderboardData,
  RegionsData,
  UtilityPod,
} from "@/types/project";

export interface WestTexasYard {
  supplier: string;
  cityAddress: string;
  phone: string;
  stockFocus: string;
  deliveryPolicy: string;
  sourceUrl: string;
}

export function loadWestTexasYards(): WestTexasYard[] {
  const csvPath = path.join(
    process.cwd(),
    "data",
    "supply_chain",
    "west_texas_csv_json",
    "west_texas_steel_yards.csv"
  );
  if (!fs.existsSync(csvPath)) return [];
  const rows = parseCsvRows(fs.readFileSync(csvPath, "utf8"));
  if (rows.length < 2) return [];
  return rows.slice(1).map((cols) => ({
    supplier: cols[0] || "",
    cityAddress: cols[1] || "",
    phone: cols[2] || "",
    stockFocus: cols[3] || "",
    deliveryPolicy: cols[4] || "",
    sourceUrl: cols[5] || "",
  }));
}

const PUBLIC_DIR = path.join(process.cwd(), "public");

export function loadUtilityPods(): UtilityPod[] {
  const catalogPath = path.join(PUBLIC_DIR, "pods", "catalog.json");
  if (!fs.existsSync(catalogPath)) return [];

  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as {
    pods: { pod_id: string; path: string; glb: string; bom: string }[];
  };

  const pods: UtilityPod[] = [];
  for (const item of catalog.pods || []) {
    const podJsonPath = path.join(PUBLIC_DIR, item.path);
    if (!fs.existsSync(podJsonPath)) continue;
    const raw = JSON.parse(fs.readFileSync(podJsonPath, "utf8"));
    const bomPath = path.join(PUBLIC_DIR, item.bom);
    const bomRaw = fs.existsSync(bomPath) ? fs.readFileSync(bomPath, "utf8") : "";

    pods.push({
      ...raw,
      glbUrl: `/${item.glb.replace(/^\//, "")}`,
      bomUrl: `/${item.bom.replace(/^\//, "")}`,
      podJsonUrl: `/${item.path.replace(/^\//, "")}`,
      bom: bomRaw ? parseBomCsv(bomRaw) : [],
    });
  }
  return pods;
}

export function loadConnectionDetails(): ConnectionDetail[] {
  const catalogPath = path.join(PUBLIC_DIR, "details", "details_catalog.json");
  if (!fs.existsSync(catalogPath)) return [];
  const raw = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as {
    id: string;
    title: string;
    category: string;
    code_ref: string;
    hardware: string[];
    svg_file: string;
  }[];

  return raw.map((d) => ({
    id: d.id,
    title: d.title,
    category: d.category,
    code_ref: d.code_ref,
    hardware: d.hardware || [],
    svgUrl: `/${d.svg_file.replace(/^\//, "")}`,
  }));
}

export function loadLaserKitInfo(): {
  assemblyCardMd: string;
  dxfUrl: string;
  svgUrl: string;
} {
  const mdPath = path.join(PUBLIC_DIR, "kits", "assembly_card.md");
  return {
    assemblyCardMd: fs.existsSync(mdPath) ? fs.readFileSync(mdPath, "utf8") : "",
    dxfUrl: "/kits/tipi_10_5in_laser_kit.dxf",
    svgUrl: "/kits/tipi_10_5in_laser_kit.svg",
  };
}

export function loadCieloVistaVarianceCsv(): FieldVarianceCsvRow[] {
  const csvPath = path.join(PUBLIC_DIR, "variance_ledger", "ai_vs_reality_variance_ledger.csv");
  if (!fs.existsSync(csvPath)) return [];
  return parseVarianceLedgerCsv(fs.readFileSync(csvPath, "utf8"));
}

export function loadRegionsData(): RegionsData {
  const p = path.join(process.cwd(), "data", "us_regions", "regional_screening.json");
  if (!fs.existsSync(p)) {
    return { metadata: { note: "" }, regions: [] };
  }
  return JSON.parse(fs.readFileSync(p, "utf8")) as RegionsData;
}

export function loadLeaderboardData(): LeaderboardData {
  const p = path.join(PUBLIC_DIR, "leaderboard.json");
  if (!fs.existsSync(p)) {
    return { generated_by: "Fieldcraft", entries: [], open_bounties: [] };
  }
  return JSON.parse(fs.readFileSync(p, "utf8")) as LeaderboardData;
}

function cleanTexExpr(expr: string): string {
  let out = expr
    .replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, body: string) =>
      body
        .split("\\\\")
        .map((line) => line.replace(/&/g, "  ").trim())
        .filter(Boolean)
        .join("\n  | ")
    )
    .replace(/\\text\{([^{}]*)\}/g, "$1")
    .replace(/\\mathbf\{([^{}]*)\}/g, "$1")
    .replace(/\^\\circ/g, "°")
    .replace(/\\%/g, "%")
    .replace(/\\times/g, "×")
    .replace(/\\max/g, "max")
    .replace(/\\min/g, "min")
    .replace(/\\left|\\right|\\!|\\;|\\,/g, "")
    .replace(/\\le/g, "≤")
    .replace(/\\ge/g, "≥")
    .replace(/\\cdot/g, "·")
    .replace(/\\land/g, "AND")
    .replace(/\\in/g, "∈")
    .replace(/_\{([^{}]+)\}/g, "_$1");

  // Unwrap nested \frac{a}{b} up to 3 passes
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1) / ($2)");
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

export function loadRootMarkdown(filename: string): string {
  const p = path.join(process.cwd(), filename);
  if (!fs.existsSync(p)) return "";
  let md = fs.readFileSync(p, "utf8");
  // Convert display $$...$$ math blocks into readable fenced blocks
  md = md.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr: string) => {
    return `\n\`\`\`text\n${cleanTexExpr(expr)}\n\`\`\`\n`;
  });
  // Convert inline $...$ math (avoiding literal currency like \$3,500 or $3,500)
  md = md.replace(/(?<!\\)\$([^$\n]+?)\$/g, (full, expr: string) => {
    if (/^\d[\d,.]*(?:\/[a-zA-Z]+)?$/.test(expr.trim())) return full;
    return `\`${cleanTexExpr(expr)}\``;
  });
  // Unescape markdown-escaped dollar signs (\$3,500 -> $3,500)
  md = md.replace(/\\\$/g, "$");
  return md;
}

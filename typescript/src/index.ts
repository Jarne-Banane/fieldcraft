/**
 * Fieldcraft / Open Building Atlas — Full TypeScript Engineering Core (v2.1 — 100% Python Parity)
 * Drop directly into Next.js / React Three Fiber (`src/lib/fieldcraft/`).
 */
import type { SpeciesCode, LumberGrade, ExposureCategory, SpanCheckResult, CutItem, StockOption, WindUpliftResult } from "./types";
export * from "./types";

function fmtFtIn(inches: number): string {
  const t = Math.round(inches);
  return `${Math.floor(t / 12)}-${t % 12}`;
}

export function checkFloorJoist(floorJoistsData: any, species: SpeciesCode, grade: LumberGrade, size: string, spacingIn: number, spanFt: number, liveLoadPsf = 40, deadLoadPsf = 10): SpanCheckResult {
  const tableKey = liveLoadPsf <= 30 ? "R502.3.1(1)_LL30_DL10_L360" : deadLoadPsf <= 10 ? "R502.3.1(2)_LL40_DL10_L360" : "R502.3.1(2)_LL40_DL20_L360";
  const entry = floorJoistsData.tables[tableKey].spans[String(spacingIn)][species][grade][size];
  const maxSpanFt = entry.inches / 12;
  return { status: spanFt <= maxSpanFt + 1e-6 ? "PASS" : "FAIL", member: `${size} ${species} ${grade} @ ${spacingIn}" o.c.`, actualSpanFt: Number(spanFt.toFixed(3)), maxSpanFt: Number(maxSpanFt.toFixed(3)), maxSpanDisplay: entry.display, dcr: Number((spanFt / maxSpanFt).toFixed(3)), codeRef: `2021 IRC Table ${tableKey.split("_")[0]}` };
}

export function checkRafter(raftersData: any, species: SpeciesCode, grade: LumberGrade, size: string, spacingIn: number, horizSpanFt: number, ceilingAttached = true): SpanCheckResult {
  const tableKey = ceilingAttached ? "R802.4.1(2)_LL20_DL10_L240" : "R802.4.1(1)_LL20_DL10_L180";
  const entry = raftersData.tables[tableKey].spans[String(spacingIn)][species][grade][size];
  const maxSpanFt = entry.inches / 12;
  return { status: horizSpanFt <= maxSpanFt + 1e-6 || entry.exceeds_26ft ? "PASS" : "FAIL", member: `${size} ${species} ${grade} @ ${spacingIn}" o.c.`, actualSpanFt: Number(horizSpanFt.toFixed(3)), maxSpanFt: Number(maxSpanFt.toFixed(3)), maxSpanDisplay: entry.display, dcr: Number((horizSpanFt / maxSpanFt).toFixed(3)), codeRef: `2021 IRC Table ${tableKey.split("_")[0]}` };
}

export function checkCeilingJoist(ceilingData: any, species: SpeciesCode, grade: LumberGrade, size: string, spacingIn: number, spanFt: number, limitedStorage = false): SpanCheckResult {
  const tableKey = limitedStorage ? "R802.5.1(2)_LL20_DL10_L240" : "R802.5.1(1)_LL10_DL5_L240";
  const entry = ceilingData.tables[tableKey].spans[String(spacingIn)][species][grade][size];
  const maxSpanFt = entry.inches / 12;
  return { status: spanFt <= maxSpanFt + 1e-6 || entry.exceeds_26ft ? "PASS" : "FAIL", member: `${size} ${species} ${grade} @ ${spacingIn}" o.c.`, actualSpanFt: Number(spanFt.toFixed(3)), maxSpanFt: Number(maxSpanFt.toFixed(3)), maxSpanDisplay: entry.display, dcr: Number((spanFt / maxSpanFt).toFixed(3)), codeRef: `2021 IRC Table ${tableKey.split("_")[0]}` };
}

export function checkHeader(headersData: any, wallType: "exterior" | "interior", supporting: string, size: string, buildingWidthFt: number, clearSpanFt: number, topBraced = true) {
  const tbl = wallType === "exterior" ? headersData.exterior_bearing_R602_7_1_snow30 : headersData.interior_bearing_R602_7_2;
  const row = tbl[supporting][size];
  const w = Math.max(12, Math.min(36, buildingWidthFt));
  let maxIn = 0, nj = 1;
  if (w <= 24) {
    const t = (w - 12) / 12;
    maxIn = row["12"].inches * (1 - t) + row["24"].inches * t;
    nj = t > 0 ? Math.max(row["12"].jack_studs, row["24"].jack_studs) : row["12"].jack_studs;
  } else {
    const t = (w - 24) / 12;
    maxIn = row["24"].inches * (1 - t) + row["36"].inches * t;
    nj = t > 0 ? Math.max(row["24"].jack_studs, row["36"].jack_studs) : row["24"].jack_studs;
  }
  if (!topBraced && /2x(8|10|12)/.test(size)) maxIn *= 0.7;
  const maxFt = maxIn / 12;
  return { status: clearSpanFt <= maxFt + 1e-6 ? "PASS" : "FAIL", maxSpanFt: Number(maxFt.toFixed(3)), maxSpanDisplay: fmtFtIn(maxIn), jackStudsEachEnd: nj, dcr: Number((clearSpanFt / maxFt).toFixed(3)) };
}

export function checkNdsBeamColumn(ndsData: any, species: SpeciesCode, grade: LumberGrade, size: string, slopedLengthFt: number, pitchDeg: number, gravityPlf: number, axialLoadLb: number, loadDuration = "roof_live_construction", repetitive = true, plyCount = 1) {
  const sec = ndsData.section_properties_table_1B[size];
  const cd = ndsData.adjustment_factors.load_duration_CD[loadDuration];
  const cr = repetitive ? ndsData.adjustment_factors.repetitive_member_Cr : 1.0;
  const props = species === "SYP" ? ndsData.southern_pine_table_4B.by_size_and_grade[size][grade] : ndsData.table_4A_species[species].grades[grade];
  const cfB = species === "SYP" ? 1.0 : ndsData.adjustment_factors.table_4A_size_factors_CF[size].Fb_2_3_thick;
  const cfC = species === "SYP" ? 1.0 : ndsData.adjustment_factors.table_4A_size_factors_CF[size].Fc;
  const FbPrime = props.Fb * cd * cfB * cr;
  const FcStar = props.Fc * cd * cfC;
  const L = slopedLengthFt * 12;
  const FcE = (0.822 * props.Emin) / Math.pow(L / sec.d_in, 2);
  const r = FcE / FcStar;
  const Cp = (1 + r) / 1.6 - Math.sqrt(Math.pow((1 + r) / 1.6, 2) - r / 0.8);
  const FcPrime = FcStar * Cp;
  const wPerp = (gravityPlf * Math.cos((pitchDeg * Math.PI) / 180)) / 12;
  const fb = (wPerp * L * L) / (8 * plyCount * sec.Sx_in3);
  const fc = axialLoadLb / (plyCount * sec.area_in2);
  const dcr = fc >= FcE ? 9.99 : Math.pow(fc / FcPrime, 2) + fb / (FbPrime * (1 - fc / FcE));
  return { status: dcr <= 1.0 ? "PASS" : "FAIL", dcr: Number(dcr.toFixed(3)), Cp: Number(Cp.toFixed(3)), fbPsi: Number(fb.toFixed(1)), fcPsi: Number(fc.toFixed(1)) };
}

export function calcWindUplift(asceData: any, params: { vUltMph?: number; exposure?: ExposureCategory; meanRoofHeightFt?: number; elevationFt?: number; roofPitchDeg?: number; roofDeadLoadPsf?: number; tributarySqft?: number; pierDiameterIn?: number; pierDepthIn?: number; pierCount?: number; totalGravityLoadLb?: number; soilClass?: string; }): WindUpliftResult {
  const v = params.vUltMph ?? 115, exp = params.exposure ?? "C", h = Math.max(15, Math.min(30, params.meanRoofHeightFt ?? 15)), elev = params.elevationFt ?? 2894;
  const kzTbl = asceData.wind_constants.Kz_table_26_10_1;
  const hKey = h <= 17.5 ? "15" : h <= 22.5 ? "20" : h <= 27.5 ? "25" : "30";
  const kz = kzTbl[hKey][exp], ke = Math.exp(-0.0000362 * elev), kd = asceData.wind_constants.Kd_buildings;
  const qh = 0.00256 * kz * ke * v * v;
  const pitch = params.roofPitchDeg ?? 15;
  const z2 = pitch < 10 ? 1.98 : pitch <= 27 ? 1.78 : 1.48;
  const grossAsd = qh * kd * z2 * 0.6;
  const netAsd = Math.max(0, grossAsd - 0.6 * (params.roofDeadLoadPsf ?? 10));
  const upliftLb = netAsd * (params.tributarySqft ?? 16);
  const dia = params.pierDiameterIn ?? 12, depth = params.pierDepthIn ?? 24, cnt = params.pierCount ?? 4;
  const areaSf = Math.PI * Math.pow(dia / 24, 2), volCf = areaSf * (depth / 12), pierWt = volCf * 145;
  const allowPsf = asceData.soil_bearing_R401_4_1[params.soilClass ?? "sand_silty_sand"].bearing_psf;
  const bearingDcr = ((params.totalGravityLoadLb ?? 3500) + pierWt * cnt) / (areaSf * cnt) / allowPsf;
  return { qhPsf: Number(qh.toFixed(2)), grossUpliftAsdPsf: Number(grossAsd.toFixed(2)), netUpliftAsdPsf: Number(netAsd.toFixed(2)), upliftPerConnectionLb: Number(upliftLb.toFixed(1)), tieRecommendation: upliftLb <= 450 ? "Simpson H2.5A (~600 lb)" : upliftLb <= 950 ? "Simpson H10A (~1,000+ lb)" : "Engineered HTT4 hold-down", pierWeightEachLb: Number(pierWt.toFixed(1)), concrete80lbBagsTotal: Math.ceil((volCf * cnt) / 0.6), bearingDcr: Number(bearingDcr.toFixed(3)), bearingStatus: bearingDcr <= 1.0 ? "PASS" : "FAIL" };
}

export function checkNecVoltageDrop(offgridData: any, awg: string, currentA: number, oneWayLengthFt: number, voltageV = 48, maxDropPct = 3.0) {
  const cond = offgridData.nec_copper_75C.conductors[awg];
  const vd = (2 * offgridData.nec_copper_75C.K_copper_75C * oneWayLengthFt * currentA) / cond.cmil;
  const pct = (vd / voltageV) * 100;
  return { status: currentA <= cond.ampacity_75C && pct <= maxDropPct ? "PASS" : "FAIL", ampacity75CA: cond.ampacity_75C, voltageDropV: Number(vd.toFixed(3)), voltageDropPct: Number(pct.toFixed(2)) };
}

export function optimize1dCuts(cuts: CutItem[], stockOptions: StockOption[], kerfIn = 0.125) {
  const pieces: { label: string; lengthIn: number }[] = [];
  for (const c of cuts) for (let i = 0; i < c.qty; i++) pieces.push({ label: c.label, lengthIn: c.lengthIn });
  pieces.sort((a, b) => b.lengthIn - a.lengthIn);
  const maxPiece = pieces[0]?.lengthIn ?? 0;
  const cheapest = [...stockOptions].filter((s) => s.lengthFt * 12 >= maxPiece).sort((a, b) => a.priceUsd / a.lengthFt - b.priceUsd / b.lengthFt)[0];
  const bins: { stockIn: number; lengthFt: number; priceUsd: number; cuts: typeof pieces; remaining: number }[] = [];
  for (const p of pieces) {
    let bestIdx = -1, bestRem = Infinity;
    bins.forEach((b, i) => {
      const need = p.lengthIn + (b.cuts.length ? kerfIn : 0);
      if (b.remaining + 1e-6 >= need && b.remaining - need < bestRem) { bestRem = b.remaining - need; bestIdx = i; }
    });
    if (bestIdx >= 0) {
      const b = bins[bestIdx], need = p.lengthIn + (b.cuts.length ? kerfIn : 0);
      b.cuts.push(p); b.remaining = Number(Math.max(0, b.remaining - need).toFixed(3));
    } else {
      bins.push({ stockIn: cheapest.lengthFt * 12, lengthFt: cheapest.lengthFt, priceUsd: cheapest.priceUsd, cuts: [p], remaining: Number(Math.max(0, cheapest.lengthFt * 12 - p.lengthIn).toFixed(3)) });
    }
  }
  const totalStockIn = bins.reduce((s, b) => s + b.stockIn, 0), totalCutIn = pieces.reduce((s, p) => s + p.lengthIn, 0);
  return { boardsRequired: bins.length, totalCostUsd: Number(bins.reduce((s, b) => s + b.priceUsd, 0).toFixed(2)), wastePct: Number((((totalStockIn - totalCutIn) / totalStockIn) * 100).toFixed(2)), boardLayouts: bins };
}

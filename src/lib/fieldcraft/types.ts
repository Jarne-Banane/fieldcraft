export type SpeciesCode = "DF-L" | "SYP" | "HF" | "SPF";
export type LumberGrade = "#1" | "#2" | "#3";
export type ExposureCategory = "B" | "C" | "D";

export interface SpanCheckResult {
  status: "PASS" | "FAIL";
  member: string;
  actualSpanFt: number;
  maxSpanFt: number;
  maxSpanDisplay: string;
  dcr: number;
  codeRef: string;
}

export interface CutItem {
  label: string;
  lengthIn: number;
  qty: number;
}

export interface StockOption {
  lengthFt: number;
  priceUsd: number;
  sku?: string;
}

export interface WindUpliftResult {
  qhPsf: number;
  grossUpliftAsdPsf: number;
  netUpliftAsdPsf: number;
  upliftPerConnectionLb: number;
  tieRecommendation: string;
  pierWeightEachLb: number;
  concrete80lbBagsTotal: number;
  bearingDcr: number;
  bearingStatus: "PASS" | "FAIL";
}

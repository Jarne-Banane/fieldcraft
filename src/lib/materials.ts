import type {BomItem} from "@/types/project";
export const lineAmount=(value:number,factor:number)=>Math.round(Math.round(value*100)*Math.round(factor*100000)/100000)/100;
export const sumLines=(rows:BomItem[],factor:number)=>rows.reduce((sum,r)=>sum+Math.round(lineAmount(r.total_cost_usd,factor)*100),0)/100;
export function isShellItem(item:BomItem,slug:string) {
  if (item.group) return /^(a(?:_|$)|tier 1\b)/i.test(item.group);
  // The original pavilion schedule has no group column. The insulation and
  // power kit are the two add-ons that reconcile to the published difference.
  if(slug==="ocotillo-24-hyperboloid")return !["OCT-09","OCT-10"].includes(item.part_id);
  return true;
}

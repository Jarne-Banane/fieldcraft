import type { ProjectCardSummary as Design } from "@/types/project";

export type Plan = {
  scope: "shell" | "listed";
  limit: string;
  extra: string;
  reserve: string;
  area: string;
  lift: string;
  q: string;
  type: string;
  status: string;
  solo: boolean;
  dark: boolean;
  log: boolean;
  passed: boolean;
  sort: string;
  compare: string[];
};

export function defaults(budget = false): Plan {
  return {
    scope: "shell", limit: budget ? "10000" : "", extra:"", reserve:"", area:"", lift:"",
    q:"", type:"", status:"", solo:false, dark:false, log:false, passed:false,
    sort:budget ? "area" : "featured", compare:[]
  };
}
export function readPlan(search:string, projects:Design[], budget=false) {
  const params = new URLSearchParams(search);
  const plan = defaults(budget);
  for (const k of ["limit","extra","reserve","area","lift"] as const) {
    const v = params.get(k);
    if (v === "" || (v && /^\d{1,9}(\.\d{1,2})?$/.test(v))) plan[k] = v;
  }
  for (const k of ["solo","dark","log","passed"] as const) plan[k] = params.get(k)==="1";
  if (params.get("scope")==="listed") plan.scope="listed";
  plan.q=(params.get("q")||"").slice(0,100);
  for (const key of ["type","status"] as const) {
    const v=params.get(key);
    if(v && projects.some(p=>p[key]===v)) plan[key]=v;
  }
  const order=params.get("sort");
  if (order && ["area","cost","featured","unit","time"].includes(order)) plan.sort=order;
  plan.compare=[...new Set((params.get("compare")||"").split(","))]
    .filter(slug=>projects.some(p=>p.slug===slug)).slice(0,3);
  return plan;
}
export function planQuery(plan:Plan,budget=false) {
  const out=new URLSearchParams();
  const base=defaults(budget);
  for (const k of Object.keys(plan) as (keyof Plan)[]) {
    const v=plan[k];
    if(String(base[k])!==String(v)) out.set(k,v===true?"1":String(v));
  }
  return out.toString();
}
export const cents=(n:number)=>Math.round(n*100);
export function estimate(p:Design,plan:Plan) {
  const materials = cents(plan.scope==="listed" ? p.listedUsd : p.shellCostUsd);
  const margin = Math.round(materials*cents(Number(plan.reserve))/10000);
  const total = materials+margin+cents(Number(plan.extra));
  return {materials:materials/100,margin:margin/100,total:total/100,
    remaining:plan.limit==="" ? null : (cents(Number(plan.limit))-total)/100};
}
const normalize=(s:string)=>s.toLowerCase().replace(/[′']/g,"").replace(/\s*[×x]\s*/g,"x");
const featured=["cielo-vista-16x32-cabin","ocotillo-24-hyperboloid","terlingua-12x16-basecamp","rimshot-cantilever-observatory","fibonacci-spiral-dome","bigbend-24x32-pueblo-hacienda"];
const priority=(slug:string)=>featured.includes(slug)?featured.indexOf(slug):featured.length;
export function selectProjects(projects:Design[],plan:Plan) {
  const q=normalize(plan.q.trim());
  const matches=projects.filter(p=>
    (!plan.type||p.type===plan.type) && (!plan.status||p.status===plan.status) &&
    (!plan.solo||p.soloFeasible) && (!plan.log||p.hasFieldLog) && (!plan.dark||p.darkSkyCompliant) &&
    (!plan.passed||(p.proofTotal>0&&p.proofStatus==="PASS"&&p.proofPassed===p.proofTotal)) &&
    (!plan.lift||(p.heaviestLiftLb!==null&&p.heaviestLiftLb<=Number(plan.lift))) &&
    p.footprintSqFt>=Number(plan.area) &&
    normalize([p.title,p.type,p.slug,p.tagline,p.dimensionsLabel].join(" ")).includes(q));
  const cost=(p:Design)=>estimate(p,plan).total;
  const fits=(p:Design)=>(estimate(p,plan).remaining??0)>=0;
  const results=matches.filter(fits).sort((a,b)=>{
    switch(plan.sort) {
      case "area":return b.footprintSqFt-a.footprintSqFt || cost(a)-cost(b);
      case "cost":return cost(a)-cost(b);
      case "unit":return cost(a)/a.footprintSqFt-cost(b)/b.footprintSqFt;
      case "time":return a.buildTimeHours-b.buildTimeHours;
      default:return priority(a.slug)-priority(b.slug);
    }
  });
  return {results,over:matches.filter(p=>!fits(p)).sort((a,b)=>cost(a)-cost(b)).slice(0,3)};
}
export function exportRows(name:string,rows:(string|number)[][]) {
  const csv=rows.map(row=>row.map(value=>{
    if(typeof value==="number")return String(value);
    const text=/^\s*[=+@-]/.test(value)?"'"+value:value;
    return '"'+text.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

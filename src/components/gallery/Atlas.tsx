"use client";
import {isPortable} from "@/lib/route";
import {pageUrl,replaceUrl} from "@/lib/route";

import React, {useEffect,useRef,useState} from "react";
import {ArrowRight,ArrowUpRight,Box,Check,Download,Link2,Plus,Search,SlidersHorizontal,X,Scale,MapPin} from "lucide-react";
import type {ProjectCardSummary as Design} from "@/types/project";
import {defaults,estimate,exportRows,planQuery,readPlan,selectProjects,type Plan} from "@/lib/planner";

const usd=(n:number)=>n.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2,minimumFractionDigits:n%1?2:0});

const checkLabel=(p:Design)=>!p.proofTotal?"No report":p.proofStatus==="WARN"?"Check warning":p.proofStatus==="FAIL"?"Failed check":p.proofPassed+"/"+p.proofTotal+" checks";
const labels:Record<string,string>={"Verified":"Catalog design","Built & Proven":"Build documented","AI Concept":"Concept"};
const priceNames={shell:"Shell",listed:"All listed materials"};

export default function Atlas({projects,budget=false,showcase,cover="/projects/desert-micro-shelter/photos/desert-envelope-complete.jpg"}:{
  projects:Design[]; budget?:boolean; showcase?:React.ReactNode; cover?:string;
}) {
  const [f,set]=useState<Plan>(()=>defaults(budget));
  const [ready,init]=useState(false);
  const [advanced,expand]=useState(false);
  const [scene,show]=useState(false);
  const [message,say]=useState("");
  const dialog=useRef<HTMLDialogElement>(null);
  const setFields=(v:Partial<Plan>)=>{set(prev=>({...prev,...v}));say("")};
  useEffect(()=>{
    const load=()=>{
      const state=readPlan(pageUrl().search,projects,budget);
      set(state);
      expand(!!(state.status||state.solo||state.area||state.lift||state.log||state.dark||state.passed||(!budget&&(state.limit||state.extra||state.reserve))));
      init(true);
    };
    load();window.addEventListener("popstate",load);
    return ()=>window.removeEventListener("popstate",load);
  },[projects,budget]);
  useEffect(()=>{
    if(!ready)return;
    const url=pageUrl();
    url.search=planQuery(f,budget);
    replaceUrl(url);
  },[f,ready,budget]);
  const {results,over}=selectProjects(projects,f);
  const picked=f.compare.map(s=>projects.find(p=>p.slug===s)!).filter(Boolean);
  const hasChanges=planQuery({...f,compare:[]},budget)!=="";
  const toggle=(slug:string)=>setFields({compare:f.compare.includes(slug)?f.compare.filter(s=>s!==slug):[...f.compare,slug].slice(0,3)});
  const copy=async()=>{
    try{
      const offline=isPortable();
      await navigator.clipboard.writeText(offline?location.hash:location.href);
      say(offline?"View settings copied. Append them to the same file’s address.":"Link copied");
    }catch{say("Copy the address from your browser.")}
  };
  function number(k:"limit"|"area"|"extra"|"lift"|"reserve",label:string,hint:string) {
    return <label className="fc-number">{label}
      <input type="number" inputMode="decimal" min="0" max="999999999" step="0.01" placeholder={hint} value={f[k]}
        onChange={e=>{const v=e.target.value;if(!v||/^\d{1,9}(\.\d{0,2})?$/.test(v))setFields({[k]:v})}}/>
    </label>;
  }
  function download(list:Design[]) {
    exportRows("fieldcraft-comparison.csv",[
      ["Design","Listed area (square feet)","Shell ($)","All rows ($)","Scope","Contingency (%)","Contingency ($)","Fixed costs ($)","Total ($)","Budget ($)","Remaining ($)","Hours","Max lift (pounds)","Saved checks","Model review"],
      ...list.map(p=>{const e=estimate(p,f);return [p.title,p.footprintSqFt,p.shellCostUsd,p.listedUsd,priceNames[f.scope],Number(f.reserve),e.margin,Number(f.extra),e.total,f.limit===""?"":Number(f.limit),e.remaining??"",p.buildTimeHours,p.heaviestLiftLb??"",p.proofStatus,p.modelIssues.join(" / ")]})
    ]);
  }
  const basis=priceNames[f.scope];
  const scenario=!!(Number(f.extra)||Number(f.reserve));
  const compareRows:[string,(p:Design)=>string][]=[
    ["Shell",p=>usd(p.shellCostUsd)],["All listed rows",p=>usd(p.listedUsd)],
    ["Beyond shell",p=>p.turnkeyCostUsd===null?"No separate tier":usd((Math.round(p.listedUsd*100)-Math.round(p.shellCostUsd*100))/100)],
    ["Contingency",p=>usd(estimate(p,f).margin)],["Fixed costs",()=>usd(Number(f.extra))],
    ["Plan total",p=>usd(estimate(p,f).total)],["Remaining",p=>f.limit?usd(estimate(p,f).remaining!):"No limit"],
    ["Listed area",p=>p.footprintSqFt+" ft²"],["Plan per ft²",p=>usd(estimate(p,f).total/p.footprintSqFt)],
    ["Width × depth × height",p=>p.dimensionsLabel],["Work estimate",p=>p.buildTimeHours+" hours"],
    ["Heaviest lift",p=>p.heaviestLiftLb===null?"Unknown":p.heaviestLiftLb+" lb"],
    ["Solo build",p=>p.soloFeasible?"Listed as feasible":"Not confirmed"],
    ["Saved checks",p=>checkLabel(p)],["Model review",p=>p.modelIssues.join(" / ")||"No flags"]
  ];
  const fields=<>{number("limit","Budget ($)","No limit")}{number("reserve","Contingency (%)","0")}{number("extra","Fixed costs ($)","0")}</>;
  const href=(p:Design)=>"/projects/"+p.slug+"/?from="+(budget?"budget":"catalog")+"&"+planQuery(f,budget);
  const otherQuery=planQuery({...f,limit:f.limit||"10000",sort:f.sort==="featured"?"area":f.sort},true);
  return <div className={"fc-atlas"+(picked.length?" has-picks":"")}>
    {!budget?<section className="fc-hero">
      <div>
        <div className="fc-kicker"><MapPin size={14}/>Terlingua, West Texas</div>
        <h1>Shelters for the<br/><em>high desert.</em></h1>
        <p>Explore open-source designs, inspect the framing in 3D and price the materials for your build.</p>
        <div className="fc-actions">
          <a className="fc-primary" href={"/budget/"+(otherQuery?"?"+otherQuery:"")}>Plan a budget <ArrowRight size={17}/></a>
          {!!showcase&&<button className="fc-outline" aria-expanded={scene} onClick={()=>show(!scene)}><Box size={17}/>{scene?"Close 3D view":"Explore in 3D"}</button>}
        </div>
      </div>
      <a href="/projects/desert-micro-shelter/" className="fc-photo">
        <img src={cover} alt="Wood-clad micro-shelter on piers in the desert" fetchPriority="high"/>
        <span>Mojave 8×8 <ArrowUpRight size={16}/></span>
      </a>
    </section>:<section className="fc-intro">
      <div className="fc-kicker">West Texas · Material estimates</div>
      <h1>Plan your build</h1>
      <p>Choose a material list, add a cushion for price changes and set aside fixed costs like delivery. The percentage applies only to materials.</p>
      <div className="fc-controls">{fields}<div className="fc-actions">{[5000,10000,25000,50000].map(n=><button key={n} className="fc-outline" aria-pressed={f.limit===String(n)} onClick={()=>setFields({limit:String(n)})}>{usd(n)}</button>)}</div></div>
    </section>}
    {scene&&showcase}
    <section id="catalog" className="fc-catalog">
      <div className="fc-row">
        <h2>{budget?"Within budget":"Design catalog"} <small aria-live="polite">{results.length} of {projects.length}</small></h2>
        <div className="fc-switch" aria-label="Price basis">{(["shell","listed"] as const).map(scope=><button key={scope} aria-pressed={f.scope===scope} onClick={()=>setFields({scope})}>{priceNames[scope]}</button>)}</div>
      </div>
      <div className="fc-bar">
        <label className="fc-search"><Search size={17}/><input type="search" maxLength={100} aria-label="Search designs" placeholder="Search by name, size or feature" value={f.q} onChange={e=>setFields({q:e.target.value})}/></label>
        <select aria-label="Design type" value={f.type} onChange={e=>setFields({type:e.target.value})}><option value="">All types</option>{[...new Set(projects.map(p=>p.type))].sort().map(t=><option key={t}>{t}</option>)}</select>
        <select aria-label="Sort designs" value={f.sort} onChange={e=>setFields({sort:e.target.value})}>
          <option value="featured">Featured first</option><option value="cost">Lowest total</option><option value="area">Largest area</option><option value="unit">Lowest cost per ft²</option><option value="time">Fewest hours</option>
        </select>
        <button className="fc-outline" aria-expanded={advanced} onClick={()=>expand(!advanced)}><SlidersHorizontal size={16}/>Filters{(f.solo||f.log||f.status||f.lift||f.area||f.dark||f.passed||(!budget&&(f.limit||scenario)))?" •":""}</button>
      </div>
      {advanced&&<div className="fc-more">
        <div className="fc-controls">{!budget&&fields}{number("area","Minimum listed ft²","Any")}{number("lift","Maximum lift (lb)","Any")}
        <label className="fc-number">Design stage<select value={f.status} onChange={e=>setFields({status:e.target.value})}><option value="">All stages</option>{[...new Set(projects.map(p=>p.status))].map(s=><option key={s} value={s}>{labels[s]||s}</option>)}</select></label></div>
        <div className="fc-actions">{([["solo","Solo feasible"],["log","Field notes"],["dark","Dark-sky tag"],["passed","All saved checks passed"]] as const).map(([k,label])=><label key={k}><input type="checkbox" checked={f[k]} onChange={e=>setFields({[k]:e.target.checked})}/> {label}</label>)}</div>
      </div>}
      <div className="fc-row fc-note">
        <span>{f.scope==="shell"?"Shell estimates exclude separately priced upgrades.":"All rows include listed upgrades where available. Scope varies by design."} {scenario&&`Includes ${Number(f.reserve)}% plus ${usd(Number(f.extra))}.`} {f.limit&&`Limit ${usd(Number(f.limit))}.`}</span>
        <div className="fc-actions">
          {hasChanges&&<button onClick={()=>set({...defaults(budget),compare:f.compare})}>Reset</button>}
          <button onClick={copy}><Link2 size={14}/>Share</button>
          <button disabled={!results.length} onClick={()=>download(results)}><Download size={14}/>Export</button>
        </div>
      </div>
      <span role="status" className="fc-note">{message}</span>
      {!results.length&&<div className="fc-empty"><h3>No designs match these settings.</h3><button className="fc-outline" onClick={()=>set({...defaults(),compare:f.compare})}>Show all designs</button></div>}
      <div className="fc-grid">{results.map((p,i)=>{
        const chosen=f.compare.includes(p.slug);
        const e=estimate(p,f);
        return <article key={p.slug} className={"fc-card"+(chosen?" chosen":"")}>
          <a className="fc-image" href={href(p)}><img loading={i<3?"eager":"lazy"} src={p.thumbnailUrl} alt={p.title+" model"}/></a>
          <div className="fc-copy">
            <div className="fc-row"><span className="fc-kicker">{p.type}</span><span className={p.proofStatus==="PASS"?"fc-meta":"fc-warn"}>{checkLabel(p)}</span></div>
            <h3><a href={href(p)}>{p.title}<ArrowUpRight size={18}/></a></h3>
            <div className="fc-meta">{p.footprintSqFt} ft² &nbsp; / &nbsp; {p.buildTimeHours} hours &nbsp; / &nbsp; {p.heaviestLiftLb??"?"} lb max lift</div>
            <div className="fc-price"><div><small>{scenario?"Plan total":f.scope==="shell"?"Shell estimate":"All listed rows"}</small><b>{usd(e.total)}</b></div>
              <button aria-pressed={chosen} disabled={!chosen&&picked.length>=3} onClick={()=>toggle(p.slug)} className="fc-outline" aria-label={"Compare "+p.title}>{chosen?<Check size={15}/>:<Plus size={15}/>}{chosen?"Selected":"Compare"}</button>
            </div>
            {e.remaining!==null&&<div className="fc-left">{usd(e.remaining)} left in budget</div>}
          </div>
        </article>
      })}</div>
      {over.length>0&&<section className="fc-over"><h3>Closest over budget</h3>{over.map(p=><div className="fc-row" key={p.slug}><a href={href(p)}>{p.title} ↗</a><button onClick={()=>setFields({limit:String(estimate(p,f).total)})}>Raise budget by {usd(-estimate(p,f).remaining!)}</button></div>)}</section>}
      <p className="fc-note">Estimates use the supplied West Texas price snapshot. Listed area can include multiple floors. Check the itemized scope before allowing for labor, site work, freight, taxes and utilities. Saved checks do not establish permit eligibility or structural approval.</p>
    </section>
    {picked.length>0&&<aside className="fc-tray no-print">
      <Scale size={19}/><strong>{picked.length} of 3</strong>
      {picked.map(p=><button className="fc-chip" key={p.slug} onClick={()=>toggle(p.slug)} aria-label={"Remove "+p.title}><img src={p.thumbnailUrl} alt=""/><X size={13}/></button>)}
      <button className="fc-primary" onClick={()=>dialog.current?.showModal()}>Compare <ArrowRight size={16}/></button>
      <button onClick={()=>setFields({compare:[]})}>Clear</button>
    </aside>}
    <dialog aria-labelledby="comparison-title" className="fc-dialog" ref={dialog}>
      <div className="fc-row"><h2 id="comparison-title">Compare designs</h2><button aria-label="Close comparison" className="fc-outline" onClick={()=>dialog.current?.close()}><X size={18}/></button></div>
      <p className="fc-note">{basis} · {Number(f.reserve)}% contingency · {usd(Number(f.extra))} fixed costs</p>
      <div className="fc-scroll"><table><thead><tr><th>Design</th>{picked.map(p=><th key={p.slug}><a href={href(p)}>{p.title} ↗</a><button className="mt-2 text-xs underline" onClick={()=>{if(picked.length===1)dialog.current?.close();toggle(p.slug)}}>Remove</button></th>)}</tr></thead>
      <tbody>{compareRows.map(([label,value])=><tr key={label}><th>{label}</th>{picked.map(p=><td key={p.slug}>{value(p)}</td>)}</tr>)}</tbody></table></div>
      <div className="fc-actions"><button className="fc-primary" onClick={()=>download(picked)}><Download size={16}/>Export comparison</button><button onClick={copy}><Link2 size={16}/>Share shortlist</button><span role="status">{message}</span></div>
    </dialog>
  </div>
}

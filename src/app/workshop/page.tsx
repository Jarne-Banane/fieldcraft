"use client";
import {useState,useEffect} from "react";
import {ArrowUpRight,Download} from "lucide-react";
import {workById,workPath} from "@/lib/exhibit";
import {animals,layout,horseGroups,download} from "@/lib/workshop";
import {isPortable,pageUrl} from "@/lib/route";
import notes from "@/lib/notes.json";
const tabs=[["review","Design reviews"],["stock","Armadillos & owls"],["horse","Horse parts"]];
function Reviews(){
 const [filter,set]=useState("All");
 const list=notes.filter(([,group])=>filter==="All"||filter===group);
 return <>
   <div className="fc-flex"><div><h2>What needs work</h2>
    <p>Start with the open questions. Geometry checks cover the display files only.</p></div>
    <label>Filter reviews <select value={filter} onChange={e=>set(e.target.value)}>{["All",...new Set(notes.map(n=>n[1]))].map(g=><option key={g}>{g}</option>)}</select></label>
   </div>
   {list.map(([id,status,title,note])=>{
    const w=workById(+id);
    return <article className="fc-review" key={id}>
     <a href={workPath(w)}><img loading="lazy" src={w.thumb} alt={w.t}/></a>
     <div><div className="ex-eyebrow">{status} · {w.t}</div><h3><a href={workPath(w)}>{title}</a></h3><p>{note}</p></div>
     <a className="ex-action" href={workPath(w)}>Inspect <ArrowUpRight size={15}/></a>
    </article>
   })}
   <div className="fc-options"><a href="/shelters/">Compare shelters ↗</a><a href="/budget/">Budget planner ↗</a></div>
 </>;
}
function Profile({index,gap}:{index:number;gap:number}){
 const {step:d,length:l,height:h,plates,tail,name}=animals[index],width=plates.length*(d+gap);
 const end=width+tail+gap;
 return <figure>
  <svg role="img" aria-label={name+" side view with "+plates.length+" plates"} viewBox={[-l-gap-.4,-10.5,end+l+gap+.8,11.4].join(" ")}>
   <g transform="scale(1 -1)">
    <path d={"M"+(-l-gap-.3)+" 0H"+(end+.3)} stroke="currentColor" strokeWidth=".04"/>
    <polygon points={[-l-gap,d,-gap,d,-gap,d+h,-l+h-gap,d+h].join(" ")} fill="#b66536"/>
    {plates.map((v,i)=><rect key={i} x={i*(d+gap)} y={i===0||i===plates.length-1?0:d} width={d} height={v} fill={i===0||i===plates.length-1?"#915232":["#c68b53","#dfa366","#d39760","#bd7746"][i%4]} stroke="#633d24" strokeWidth=".034"/>)}
    <rect x={width+gap} y={d} width={tail} height=".75" fill="#915232"/>
   </g>
  </svg>
  <figcaption><strong>{name} · {plates.length} shell plates</strong><br/>{plates.join(" · ")} inches</figcaption>
 </figure>
}
function Stock(){
 const [counts,set]=useState([1,2,1]),[gap,spread]=useState(.3),[kerf,saw]=useState(.125);
 const boards=layout(counts,kerf),total=boards.reduce((a,b)=>a+b.cuts.length,0);
 const emit=()=>download("Fieldcraft-blanks.csv",[["Nominal stock","Board","Blank","Inches","Kerf per blank (inches)","Total end trim per board (inches)","Board remainder (inches)"],...boards.flatMap(b=>b.cuts.map(c=>[b.stock,b.number,c.label,c.length,kerf,2,b.free]))]);
 return <>
  <div className="fc-flex"><div><h2>One batch, four stock sizes</h2>
    <p>Indoor prototypes · blank lengths in inches. Head lengths use the long edge. The drawings show placement only.</p></div>
    <a className="ex-action" href={workPath(workById(11))}>Open the family model ↗</a></div>
  <div className="fc-draw"><Profile index={0} gap={gap}/><Profile index={1} gap={gap}/>
   <label>Separate plates <input type="range" value={gap} min="0" max="1.5" step=".05" onChange={e=>spread(+e.target.value)}/></label>
  </div>
  <div className="fc-form">{["Adults","Pups","Owl pairs"].map((label,i)=><label key={label}>{label}
   <select value={counts[i]} onChange={e=>set(counts.map((n,j)=>i===j?+e.target.value:n))}>{Array.from({length:21},(_,k)=><option key={k}>{k}</option>)}</select>
   </label>)}
   <label>Saw kerf<select value={kerf} onChange={e=>saw(+e.target.value)}><option value="0.09375">3/32″</option><option value="0.125">1/8″</option><option value="0.15625">5/32″</option></select></label>
  </div>
  <div className="fc-flex"><div aria-live="polite"><h3>{boards.length} eight-foot boards · {total} blanks</h3>
    <p>Reserves 2″ total at the ends of each board and one saw kerf per blank. Assumes clear stock. Allow extra for defects and test cuts.</p></div>
    <button className="ex-cta" disabled={!total} onClick={emit}><Download size={16}/> Export blank list</button></div>
  {boards.map(b=><details key={b.stock+b.number} className="fc-board"><summary>{b.stock} · board {b.number} · {b.cuts.length} blanks · {b.free}″ left
   <span className="fc-bar" aria-hidden="true">{b.cuts.map((c,i)=><span key={i} title={c.label+" · "+c.length+"″"} style={{width:100*c.length/94+"%"}}/>)}</span></summary>
   <ol>{b.cuts.map((c,i)=><li key={i}>{c.label} <strong>{c.length}″</strong></li>)}</ol>
  </details>)}
  <div className="fc-options"><a href={workById(11).docs[0]} download="Armadillo-Family.pdf">Download the original drawing ↓</a><a href={workPath(workById(86))}>Burrowing owls ↗</a></div>
 </>;
}
function Horse(){
 const [q,search]=useState(""),[repeat,only]=useState(false);
 const list=horseGroups.filter(g=>(!repeat||g.length>1)&&g.some(row=>row.join(" ").toLowerCase().includes(q.trim().toLowerCase())));
 const total=list.reduce((n,g)=>n+g.length,0);
 const exportGroups=()=>download("Fieldcraft-horse-groups.csv",[["Count","Group","Stock concept","World X inches","World Y inches","World Z inches","Phase","Components"],...list.map(g=>[g.length,...g[0].slice(2),g.map(r=>r[0]+" "+r[1]).join(" | ")])]);
 return <>
  <div className="fc-flex"><div><h2>Quarter Horse · second study</h2><p>254 components fall into 142 groups by phase, category, stock and world-space dimensions. Matching dimensions can hide different shapes. Review the names before reusing a pattern.</p></div>
   <a className="ex-action" href={workPath(workById(32))}>View horse ↗</a></div>
  <div className="fc-flex"><input type="search" aria-label="Search horse parts" placeholder="Find a part, phase or stock" value={q} onChange={e=>search(e.target.value)}/>
   <label><input type="checkbox" checked={repeat} onChange={e=>only(e.target.checked)}/> Repeated groups only</label>
   <button className="ex-cta" disabled={!list.length} onClick={exportGroups}><Download size={16}/> Export groups</button></div>
  <p role="status">{list.length} groups · {total} components · inches along X, Y and Z. Expand a group to see its members.</p>
  {list.map(g=><details key={g[0][0]} className="fc-part">
    <summary><b>{g.length} ×</b><span>{g[0][2]} · {g[0][3]}</span><span>{g[0].slice(4,7).join(" × ")}″</span><small>{g[0][7]}</small></summary>
    {g.map(row=><p key={row[0]}>{row[0]} · {row[1]}</p>)}
  </details>)}
 </>;
}
export default function Workshop(){
 const [tab,select]=useState(()=>typeof location!=="undefined"&&isPortable()?pageUrl().searchParams.get("tab")||"review":"review");
 useEffect(()=>{function read(){select(pageUrl().searchParams.get("tab")||"review")}
 read();window.addEventListener("hashchange",read);window.addEventListener("popstate",read);
 return ()=>{window.removeEventListener("hashchange",read);window.removeEventListener("popstate",read)}},[]);
 return <div className="ex ex-bound fc-shop">
  <div className="ex-eyebrow">Fieldcraft &nbsp; / &nbsp; West Texas</div><h1>Workshop</h1>
  <nav>{tabs.map(([key,label])=><a key={key} aria-current={tab===key?"page":undefined} href={"/workshop/?tab="+key}>{label}</a>)}</nav>
  {tab==="stock"?<Stock/>:tab==="horse"?<Horse/>:<Reviews/>}
 </div>
}

"use client";
import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
import {familyOf,workPath,number,type Work} from "@/lib/exhibit";
export function Versions({work,back}:{work:Work;back:string}){
 const frames=familyOf(work);
 const [i,frame]=useState(()=>frames.findIndex(w=>w.id===work.id));
 if(frames.length===1)return null;
 const w=frames[i];
 return <section className="ex-history" id="versions">
   <div><img src={w.views[0]} alt={w.t+" · "+w.src}/></div>
   <div>
    <div className="ex-eyebrow">Related versions &nbsp; / &nbsp; {number(i+1)} of {number(frames.length)}</div>
    <h2>{frames[0].t}</h2>
    <label>Compare versions
      <input type="range" value={i} min="0" max={frames.length-1} onChange={e=>frame(+e.target.value)} aria-valuetext={w.t}/>
    </label>
    <div className="fc-strip">{frames.map((f,j)=><button title={f.t} key={f.id} aria-pressed={j===i} onClick={()=>frame(j)}><img loading="lazy" src={f.thumb} alt={f.t}/></button>)}</div>
    <div aria-live="polite"><h3>{w.t}</h3><p>{w.n}</p>
      <p className="ex-caption">{i===0?"Featured version · ":""}#{w.rank} · {w.st}{w.model?" · 3D":""}{w.docs.length?" · "+w.docs.length+" files":""}</p></div>
    {w.id!==work.id?<a className="ex-action" href={workPath(w)+back}>Open this version <ArrowUpRight size={16}/></a>:<p className="ex-caption">Currently viewing</p>}
   </div>
 </section>
}

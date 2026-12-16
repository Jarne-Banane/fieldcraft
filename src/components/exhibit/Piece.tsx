"use client";
import {isPortable} from "@/lib/route";
import {useState,useEffect,useRef} from "react";
import {ArrowLeft,ArrowRight,ArrowUpRight,Download,Box,Link2,Maximize2,X,Image as Still} from "lucide-react";
import dynamic from "next/dynamic";
import {collection,number,related,workPath,type Work} from "@/lib/exhibit";
import notes from "@/lib/notes.json";
import {familyOf} from "@/lib/exhibit";
import TipiStudy from "./TipiStudy";
import {Versions} from "./Versions";
import {useShelf,Tile,HeartButton} from "./Common";
import {ModelBoundary} from "@/components/viewer/ModelBoundary";
import {pageUrl} from "@/lib/route";
import {modelBytes} from "@/lib/binary";
const Viewer=dynamic(()=>import("./Orbit").then(m=>m.Orbit),{ssr:false,loading:()=> <p>Opening viewer…</p>});
export default function Piece({work:w}:{work:Work}){
 const shelf=useShelf(),dialog=useRef<HTMLDialogElement>(null);
 const [view,show]=useState(0),[active,inspect]=useState(false),[message,tell]=useState(""),[back,go]=useState("");
 const near=related(w),versions=familyOf(w),note=notes.find(n=>n[0]===w.id);
 const [revision,switchTo]=useState(false);
 const file=revision?w.alternate:w.model;
 const previous=collection[(w.rank-2+collection.length)%collection.length],next=collection[w.rank%collection.length];
 useEffect(()=>{go(pageUrl().searchParams.get("browse")||"")},[]);
 useEffect(()=>{
   function browse(e:KeyboardEvent){
     if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||dialog.current?.open||e.target instanceof HTMLInputElement)return;
     if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
     const path=workPath(e.key==="ArrowLeft"?previous:next)+(back?"?browse="+encodeURIComponent(back):"");
     location.assign(isPortable()?"#"+path:path);
   }
   window.addEventListener("keydown",browse);return ()=>window.removeEventListener("keydown",browse)
 },[previous,next,back]);
 const arg=back?"?browse="+encodeURIComponent(back):"";
 async function share(){
  try{
   const u=pageUrl();u.search="";
   const local=isPortable();
   await navigator.clipboard.writeText(local?"#"+u.pathname:u.href);
   tell(local?"Copied the path for use with this offline edition.":"Link copied")
  }catch{tell("Copy the address from your browser.")}
 }
 async function save(){
  try{
    tell("Preparing model…");
    const bytes=await modelBytes(file),a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([bytes],{type:"model/gltf-binary"}));a.download=w.slug+(revision?"-13-2":"")+".glb";
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);tell("Model download requested.");
  }catch{tell("Unable to open this model in your browser.")}
 }
 return <div className="ex ex-bound ex-piece">
   <nav aria-label="Browse by rank" className="ex-browse">
    <a href={"/"+(back?"?"+back:"")+"#collection"}><ArrowLeft size={17}/> Collection</a>
    <div><a aria-label={"Previous · "+previous.t} href={workPath(previous)+arg}><ArrowLeft size={16}/></a>
      <span>#{number(w.rank)} / {collection.length}</span>
      <a aria-label={"Next · "+next.t} href={workPath(next)+arg}><ArrowRight size={16}/></a></div>
   </nav>
   {w.id===176?<div className="ex-notes" style={{maxWidth:"none"}}>
     <div className="fc-options"><h1 style={{fontSize:"clamp(26px,3vw,46px)",margin:0}}>{w.t}</h1><div className="ex-buttons"><HeartButton w={w} shelf={shelf} full/><button className="ex-action" onClick={share}>Copy link</button></div></div>
     <div role="status">{message}</div>
     <TipiStudy/>
     <div className="fc-options"><a href={w.target}>Original glass-dormer plans and costs ↗</a><button className="ex-action" onClick={save}>Download covered octagon ↓</button></div>
   </div>:<div className="ex-detail">
     <div className="ex-media">
      <div className="ex-stage">
        {active?<ModelBoundary preview={w.views[0]} name={w.t}><Viewer key={file} path={file}/></ModelBoundary>:
        <button onClick={()=>dialog.current?.showModal()} aria-label="Enlarge image"><img src={w.views[view]} alt={w.t+" · "+w.src}/><Maximize2 size={19}/></button>}
      </div>
      <div className="ex-rail">
       {w.model&&<button className="ex-cta" onClick={()=>inspect(!active)}>{active?<><Still size={16}/> Images</>:<><Box size={17}/> View in 3D</>}</button>}
       {w.views.length>1&&w.views.map((v,i)=><button key={v} className="ex-mini" aria-pressed={i===view&&!active} onClick={()=>{show(i);inspect(false)}}><img src={v} alt={"View "+(i+1)}/></button>)}
      </div>
      {w.alternate&&<label className="ex-alternate"><input type="checkbox" checked={revision} onChange={e=>{switchTo(e.target.checked);inspect(true)}}/> Use the 13.2 fit study for viewing and download</label>}
      <p className="ex-caption">{active?"Drag to orbit · Scroll or pinch to zoom · Separation is illustrative":w.src}</p>
     </div>
     <div className="ex-notes">
      <a href={"/?series="+encodeURIComponent(w.g)+"&sort=Series+order#collection"} className="ex-eyebrow">{w.g} <ArrowUpRight size={15}/></a>
      <h1>{w.t}</h1>
      <p className="ex-facts">{w.s}</p>
      {w.hook&&<p className="ex-hook">{w.hook}</p>}
      <p>{w.n}</p>
      {versions.length>1&&<button className="fc-link" onClick={()=>document.getElementById("versions")?.scrollIntoView({block:"start"})}>Compare {versions.length} versions ↓</button>}
      {note&&<aside className="fc-note"><a href="/workshop/" className="ex-eyebrow">{note[1]} · Workshop ↗</a><h3>{note[2]}</h3><p>{note[3]}{w.id===193&&" Do not build from this model."}</p></aside>}
      {[11,86].includes(w.id)&&<a className="ex-action" href="/workshop/?tab=stock">Plan a batch ↗</a>}
      {w.id===32&&<a className="ex-action" href="/workshop/?tab=horse">Explore 254 components ↗</a>}
      <div className="ex-buttons"><HeartButton w={w} shelf={shelf} full/><button className="ex-action" onClick={share}><Link2 size={16}/> Copy link</button></div>
      <div role="status">{message}{shelf.temporary&&" Saving on this page only."}</div>
      {w.target&&<a className="ex-cta" href={w.target}>{w.kind==="Utility"?"Utility catalog":"Open plans & costs"} <ArrowUpRight size={16}/></a>}
      {w.warning&&!note&&<p className="ex-warning">Review · {w.warning}</p>}
      {(w.model||w.docs.length>0)&&<section className="ex-files">
       <h3>Studio files</h3>
       {w.model&&<button onClick={save}>Download 3D model <Download size={16}/></button>}
       {w.docs.map(path=><a key={path} href={path} download={path.split("/").pop()}>{path.split("/").pop()?.replace(/[-_]/g," ")}<Download size={16}/></a>)}
       <p>Design studies. Verify dimensions, joints and site conditions before building.</p>
      </section>}
      <p className="ex-caption">#{number(w.rank)} in predicted click appeal · Editorial selection</p>
     </div>
   </div>}
   <dialog className="ex-zoom" ref={dialog}><button aria-label="Close image" className="ex-close" onClick={()=>dialog.current?.close()}><X/></button><img src={w.views[view]} alt={w.t}/></dialog>
   <Versions work={w} back={arg}/>
   {near.length>0&&<section className="ex-related"><h2>From the same series</h2>
     <div className="ex-grid">{near.map(s=><Tile w={s} key={s.id} shelf={shelf} back={arg}/>)}</div></section>}
   <a className="ex-next" href={workPath(next)+arg}>Next by rank &nbsp;·&nbsp; {next.t}<ArrowRight size={22}/></a>
 </div>
}

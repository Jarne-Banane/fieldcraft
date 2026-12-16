"use client";
import {isPortable} from "@/lib/route";
import {useState,useRef,useEffect} from "react";
import {ArrowRight,ArrowUpRight,ArrowLeft,Shuffle,Heart,Search,X,Download,Scale,ChevronDown,Info} from "lucide-react";
import {pageUrl,replaceUrl} from "@/lib/route";
import {collection as all,designs,groups,sorts,series,selectWorks,number,workPath} from "@/lib/exhibit";
import {Tile,useShelf} from "@/components/exhibit/Common";

const features=[176,61,193,27,183,62].map(id=>all.find(w=>w.id===id)!);
const voteKey="fieldcraft-picks-v1";
function Featured(){
 const [i,slide]=useState(0);
 const w=features[i],parts=w.t.split(/ (?=XIV$|XI$|VI$)/);
 const change=(dir:number)=>slide((i+dir+features.length)%features.length);
 return <section className={"ex-cover ex-cover-"+w.id} aria-label="Featured creations">
   <a href={workPath(w)} className="ex-art" tabIndex={-1}><img key={w.id} fetchPriority="high" src={w.views[w.id===27?1:0]} alt={w.t+" · "+w.src}/></a>
   <div className="ex-bound">
     <div className="ex-intro" aria-live="polite">
       <div className="ex-eyebrow"><span className="ex-sun"/> West Texas &nbsp; / &nbsp; Featured work</div>
       <h1 key={w.id}>{parts[0]}{parts[1]&&<sup>{parts[1]}</sup>}</h1>
       <p>{w.hook}</p>
       <a className="ex-cta" href={workPath(w)}>Explore the piece <ArrowUpRight size={19}/></a>
     </div>
     <div className="ex-pager">
       <button aria-label="Previous feature" onClick={()=>change(-1)}><ArrowLeft size={18}/></button>
       <button aria-label="Next feature" onClick={()=>change(1)}><ArrowRight size={18}/></button>
       <span>{number(i+1)}</span>
       <div>{features.map((f,j)=><button key={f.id} aria-label={"Feature "+f.t} aria-pressed={i===j} onClick={()=>slide(j)}/>)}</div>
       <span>{number(features.length)}</span>
     </div>
     <small>{w.src} &nbsp; / &nbsp; {w.s}</small>
   </div>
 </section>
}

export default function Home(){
 const shelf=useShelf();
 const [every,setEvery]=useState(false);
 const [group,choose]=useState(groups[0]),[q,search]=useState(""),[family,setFamily]=useState("");
 const [sort,setSort]=useState(sorts[0]),[ready,start]=useState(false);
 const [votes,setVotes]=useState<Record<number,number>>({}), [pair,setPair]=useState<number[]>([]),[round,setRound]=useState(0);
 const [limit,more]=useState(24),[temporary,note]=useState(false);
 const duel=useRef<HTMLDialogElement>(null), info=useRef<HTMLDialogElement>(null), input=useRef<HTMLInputElement>(null);
 useEffect(()=>{
   function read(){
    const query=pageUrl().searchParams,tab=query.get("show")||"",order=query.get("sort")||"",f=query.get("series")||"";
    setEvery(query.get("versions")==="all");
    choose(groups.includes(tab)?tab:groups[0]);search(query.get("q")||"");setFamily(series.includes(f)?f:"");setSort(sorts.includes(order)?order:sorts[0]);
    more(Math.min(all.length,Math.max(24,Number(query.get("count"))||24)));start(true);
   }
   read();try{const saved=JSON.parse(localStorage.getItem(voteKey)||"{}");if(saved&&typeof saved==="object")setVotes(saved)}catch{note(true)}
   function keys(e:KeyboardEvent){if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&!duel.current?.open&&!info.current?.open&&document.activeElement!==input.current){e.preventDefault();input.current?.focus()}}
   addEventListener("popstate",read);addEventListener("hashchange",read);addEventListener("keydown",keys);
   return ()=>{removeEventListener("popstate",read);removeEventListener("hashchange",read);removeEventListener("keydown",keys)}
 },[]);
 const args=new URLSearchParams();
 if(group!==groups[0])args.set("show",group);if(q)args.set("q",q);if(family)args.set("series",family);if(sort!==sorts[0])args.set("sort",sort);if(limit>24)args.set("count",String(limit));
 if(every)args.set("versions","all");
 const query=args.toString();
 useEffect(()=>{if(ready){const u=pageUrl();u.search=query;replaceUrl(u)}},[ready,query]);
 const works=selectWorks(group,q,family,sort,shelf.ids,votes,every);
 const back=query?"?browse="+encodeURIComponent(query):"";
 const clear=()=>{setEvery(false);choose(groups[0]);search("");setFamily("");setSort(sorts[0]);more(24)};
 function draw(){
   if(works.length<2)return;
   const a=Math.floor(Math.random()*works.length),b=(a+1+Math.floor(Math.random()*(works.length-1)))%works.length;
   setPair([works[a].id,works[b].id]);
 }
 function pick(id:number){
    const v={...votes,[id]:(votes[id]||0)+1};setVotes(v);setRound(n=>n+1);
    try{localStorage.setItem(voteKey,JSON.stringify(v))}catch{note(true)}
    draw();
 }
 return <div className="ex">
  <Featured/>
  <section className="ex-bound ex-library" id="collection">
    <div className="ex-head"><div><h2>The collection <sup>{every||group==="Saved"?all.length:designs.length}</sup></h2>
      <button className="ex-info" onClick={()=>info.current?.showModal()}><Info size={14}/> Ranked by predicted click appeal</button></div>
      <div className="ex-buttons"><button className="ex-action" disabled={!works.length} onClick={()=>{
       const path=workPath(works[Math.floor(Math.random()*works.length)])+back;
       location.assign(isPortable()?"#"+path:path);
      }}><Shuffle size={16}/> Surprise me</button>
      <button disabled={works.length<2} className="ex-cta" onClick={()=>{draw();setRound(0);duel.current?.showModal()}}><Scale size={17}/> Pick a favorite</button></div>
    </div>
    <div className="ex-tabs" role="group" aria-label="Filter collection">
      {groups.map((s,i)=><button aria-pressed={s===group} key={s} onClick={()=>{choose(s);setFamily("");more(24)}}>{i===6&&<Heart size={15}/>}{s} <span>{selectWorks(s,"","","",shelf.ids,{},every).length}</span></button>)}
    </div>
    <div className="ex-find">
      <label><Search size={18}/><input value={q} ref={input} onChange={e=>{search(e.target.value);more(24)}} placeholder="Search by animal, project or #rank" aria-label="Search collection"/>
       {q?<button onClick={()=>search("")} aria-label="Clear search"><X size={17}/></button>:<kbd>/</kbd>}</label>
      <label><select aria-label="Series" value={family} onChange={e=>{setFamily(e.target.value);more(24)}}><option value="">All series</option>{series.map(s=><option key={s}>{s}</option>)}</select><ChevronDown size={16}/></label>
      <label><select aria-label="Sort" value={sort} onChange={e=>setSort(e.target.value)}>{sorts.map(s=><option key={s}>{s}</option>)}</select><ChevronDown size={16}/></label>
    </div>
    <div className="fc-options">
      {group==="Saved"?<span>All saved versions are shown.</span>:<label><input type="checkbox" checked={every} onChange={e=>{setEvery(e.target.checked);more(24)}}/> Show every version <small>{designs.length} designs · {all.length} entries</small></label>}
      <a href="/workshop/">Workshop &amp; design reviews <ArrowRight size={16}/></a>
    </div>
    {(q||family||group!==groups[0]||sort!==sorts[0])&&<div className="ex-filter"><span role="status">{works.length} results {sort===sorts[3]&&" · Your votes first, then predicted appeal"}</span><button onClick={clear}>Clear filters ×</button></div>}
    {(shelf.temporary||temporary)&&<p>Browser storage unavailable. Picks and saves last for this page only.</p>}
    <div className="ex-grid">{works.slice(0,limit).map(w=><Tile key={w.id} w={w} back={back} shelf={shelf} votes={sort===sorts[3]?votes[w.id]:0}/>)}</div>
    {!works.length&&<div className="ex-empty"><h3>{group==="Saved"&&!shelf.ids.length?"Your shelf is empty":"No matches"}</h3>
    <p>{group==="Saved"&&!shelf.ids.length?"Use the heart on a piece to keep it here.":"Try a shorter search or a different series."}</p><button className="ex-action" onClick={clear}>Browse everything</button></div>}
    <div className="ex-more">{limit<works.length&&<><button className="ex-cta" onClick={()=>more(v=>v+24)}>Show {Math.min(24,works.length-limit)} more <ChevronDown size={16}/></button><button onClick={()=>more(all.length)}>Show all {works.length}</button></>}
    <a href="/click-ranking.csv" download="Fieldcraft-Ranking.csv"><Download size={15}/> Download all rankings</a></div>
    <div className="ex-promo"><h2>Planning a build?</h2><p>Compare 15 shelters, inspect the framing and build a materials budget.</p><a className="ex-action" href="/shelters/">Visit the shelter atlas <ArrowRight size={18}/></a></div>
  </section>
  <dialog className="ex-dialog" ref={info}>
    <button className="ex-close" onClick={()=>info.current?.close()} aria-label="Close"><X/></button>
    <div className="ex-eyebrow">Editorial ranking</div><h2>What earns a click?</h2>
    <p>Imagine seeing each piece once, at phone size. Does the silhouette read immediately? Is there a surprise in the scale or material? Does the picture make you wonder how it was built?</p>
    <p>The order favors those qualities and gives distinctive designs priority over similar revisions. Every version keeps its own rank, so the grouped view skips numbers. Turn on “Show every version” to see the full order. These are editorial predictions. No traffic data went into them.</p>
    <p>Use Pick a favorite to create your own order on this device. The shelter leaderboard scores engineering submissions separately.</p>
    <a className="ex-action" href="/click-ranking.csv" download="Fieldcraft-Ranking.csv"><Download size={16}/> Ranking spreadsheet</a>
  </dialog>
  <dialog className="ex-dialog ex-duel" ref={duel}>
    <button className="ex-close" aria-label="Close" onClick={()=>duel.current?.close()}><X/></button>
    <div className="ex-eyebrow">Round {number(round+1)} &nbsp; / &nbsp; On this device</div>
    <h2>Which would you click?</h2>
    <div className="ex-pair">{pair.map(id=>{const w=all.find(x=>x.id===id)!;return <button key={id} onClick={()=>pick(id)}><img alt="" src={w.thumb}/>{w.t}</button>})}</div>
    <div className="ex-filter"><button onClick={draw}>Skip this pair</button><button className="ex-cta" onClick={()=>{setSort(sorts[3]);duel.current?.close()}}>See my picks <ArrowRight size={16}/></button></div>
  </dialog>
 </div>
}

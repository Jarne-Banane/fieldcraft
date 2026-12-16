"use client";
import {useEffect,useState} from "react";
import {Heart,Box,ArrowUpRight} from "lucide-react";
import {type Work,familyOf,number,workPath} from "@/lib/exhibit";
const key="fieldcraft-saved-v5";
export function useShelf(){
  const [ids,set]=useState<number[]>([]);
  const [temporary,note]=useState(false);
  useEffect(()=>{
    function sync(){try{
      const saved=JSON.parse(localStorage.getItem(key)||"[]");
      if(Array.isArray(saved))set(saved.filter(Number.isInteger));
    }catch{note(true)}}
    sync();window.addEventListener("storage",sync);return ()=>window.removeEventListener("storage",sync)
  },[]);
  return {ids,temporary,toggle:(id:number)=>{
    const next=ids.includes(id)?ids.filter(n=>n!==id):[...ids,id];
    set(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{note(true)}
  }};
}
export type Shelf=ReturnType<typeof useShelf>;
export function HeartButton({w,shelf,full=false}:{w:Work;shelf:Shelf;full?:boolean}){
  const active=shelf.ids.includes(w.id);
  return <button className={full?"ex-action":"ex-heart"} type="button" onClick={()=>shelf.toggle(w.id)} aria-pressed={active} aria-label={(active?"Unsave ":"Save ")+w.t}>
    <Heart size={17} fill={active?"currentColor":"none"}/>{full&&(active?"Saved":"Save")}
  </button>
}
export function Tile({w,shelf,votes,back=""}:{w:Work;shelf:Shelf;votes?:number;back?:string}){
  return <article className="ex-tile">
    <a href={workPath(w)+back}>
      <div className="ex-photo">{w.fit&&<img className="ex-bleed" alt="" loading="lazy" src={w.thumb}/>}<img className={w.fit?"ex-whole":""} loading="lazy" alt={w.t+" · "+w.src} src={w.thumb}/>
        <span className="ex-index">#{number(w.rank)}</span>
        {w.model&&<span className="ex-badge"><Box size={14}/> 3D</span>}
      </div>
      <div className="ex-eyebrow">{w.kind} <span>/</span> {w.st}{familyOf(w).length>1&&" · "+familyOf(w).length+" versions"}{!!votes&&" · "+votes+" picks"}</div>
      <h3>{w.t}<ArrowUpRight size={18}/></h3>
      <p>{w.s}</p>
    </a>
    <HeartButton w={w} shelf={shelf}/>
  </article>
}

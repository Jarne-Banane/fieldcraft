"use client";
import {useState,useEffect} from 'react'
import {Bookmark} from 'lucide-react'
const key='fieldcraft-saved-designs'
let memory:string[]=[]
function read(){try{return JSON.parse(localStorage.getItem(key)||'[]') as string[]}catch{return memory}}
export function useSaved(){
 const [saved,set]=useState<string[]>([])
 useEffect(()=>{const sync=()=>set(read());sync();window.addEventListener('storage',sync);window.addEventListener(key,sync)
 return ()=>{window.removeEventListener('storage',sync);window.removeEventListener(key,sync)}},[])
 return saved
}
export function Save({slug,name,show=false}:{slug:string;name:string;show?:boolean}){
 const on=useSaved().includes(slug)
 function update(){const a=read();memory=a.includes(slug)?a.filter(v=>v!==slug):[...a,slug];try{localStorage.setItem(key,JSON.stringify(memory))}catch{}window.dispatchEvent(new Event(key))}
 return <button className={'fc-save'+(show?' fc-wide':'')} title={on?'Remove from saved':'Save design'} aria-label={(on?'Unsave ':'Save ')+name} aria-pressed={on} onClick={update}><Bookmark size={18} fill={on?'currentColor':'none'}/>{show&&(on?'Saved':'Save')}</button>
}

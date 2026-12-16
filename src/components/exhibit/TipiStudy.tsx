"use client";
import {useEffect,useRef,useState} from "react";
export default function TipiStudy(){
 const ref=useRef<HTMLIFrameElement>(null);
 const [height,set]=useState(970);
 useEffect(()=>{
   const receive=(event:MessageEvent)=>{
    if(event.source!==ref.current?.contentWindow)return;
    const h=event.data?.tipiHeight;
    if(Number.isFinite(h)&&h>500&&h<15000)set(h+4);
   };
   window.addEventListener("message",receive);
   return ()=>window.removeEventListener("message",receive);
 },[]);
 return <iframe ref={ref} title="Terlingua timber teepee · interactive model" src="/tipi/Terlingua.html" style={{width:"100%",display:"block",height,border:0,borderRadius:14}}/>;
}

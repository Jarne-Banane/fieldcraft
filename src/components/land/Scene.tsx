"use client"
import {useEffect,useRef,useState} from 'react'
import {Sun,Moon,RotateCcw,Plus,Minus,Download,ImageIcon} from 'lucide-react'
import type {Plan} from './plot'
import css from './land.module.css'
function save(blob:Blob,name:string){
 const a=document.createElement('a')
 a.download='Fieldcraft-'+name;a.href=URL.createObjectURL(blob)
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
export function Scene({plan}:{plan:Plan}){
 const canvas=useRef<HTMLCanvasElement>(null)
 const [night,setNight]=useState(false),[ready,show]=useState(false),[err,fail]=useState(false)
 const action=useRef<(key:string)=>void>(()=>{})
 useEffect(()=>{
  let dead=false,cleanup=()=>{}
  show(false);fail(false)
  const id=requestAnimationFrame(()=>Promise.all([import('../../../public/atelier/land.mjs'),import('../../../public/atelier/cpu.mjs'),import('../../../public/atelier/model.mjs')]).then(([{compound},{cpu},{binaryModel}])=>{
    if(dead||!canvas.current)return
    const c=canvas.current,scene=compound(plan.items,plan.width,plan.depth),view=cpu(c,scene)
    let az=23,el=35,zoom=1,evening=night,raf=0,timer=0,drag=false
    const paint=(draft=false)=>{
      drag=draft;clearTimeout(timer)
      if(!raf)raf=requestAnimationFrame(()=>{raf=0;view.render({az,el,zoom,night:evening,drag});show(true)})
      if(draft)timer=window.setTimeout(()=>paint(),150)
    }
    const size=new ResizeObserver(()=>paint());size.observe(c)
    const tally=new Map<number,[number,number]>()
    const change=(factor:number)=>{zoom=Math.max(.6,Math.min(4,zoom*factor))}
    const stop=(e:PointerEvent)=>{tally.delete(e.pointerId);if(!tally.size)paint()}
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);tally.set(e.pointerId,[e.clientX,e.clientY])}
    c.onpointermove=e=>{
      const last=tally.get(e.pointerId)
      if(!last)return
      const other=Array.from(tally.entries()).find(([id])=>id!==e.pointerId)?.[1]
      const x=e.clientX,y=e.clientY
      if(other)change(Math.hypot(x-other[0],y-other[1])/Math.max(1,Math.hypot(last[0]-other[0],last[1]-other[1])))
      else{az-=(x-last[0])*.42;el=Math.max(5,Math.min(90,el+(y-last[1])*.34))}
      tally.set(e.pointerId,[x,y]);paint(true)
    }
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=stop
    c.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','+','-','='].includes(e.key))return
      e.preventDefault()
      if(e.key==='Home')action.current('reset')
      else if(e.key.startsWith('Arrow')){
       az+=(e.key==='ArrowRight'?-12:e.key==='ArrowLeft'?12:0)
       el=Math.max(5,Math.min(90,el+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0)))
      }else change(e.key==='-'?.8:1.25)
      paint()
    }
    c.ondblclick=()=>action.current('reset')
    c.onwheel=e=>{e.preventDefault();change(Math.exp(-Math.min(130,Math.max(-130,e.deltaY))*.002));paint(true)}
    action.current=k=>{
     if(k==='file'){const b=binaryModel(scene);save(new Blob([new Uint8Array(b)],{type:'model/gltf-binary'}),'site.glb');return}
     if(k==='picture'){view.render({az,el,zoom,night:evening});c.toBlob(b=>{if(b)save(b,'site.png')});return}
     if(k==='night'){evening=!evening;setNight(evening)}
     if(k==='reset'){az=23;el=35;zoom=1}
     if(k==='in'||k==='out')change(k==='in'?1.25:.8)
     paint()
    }
    cleanup=()=>{size.disconnect();clearTimeout(timer);cancelAnimationFrame(raf);c.onwheel=c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointercancel=c.onlostpointercapture=c.onkeydown=c.ondblclick=null;action.current=()=>{};view.dispose()}
    paint()
  }).catch(()=>{if(!dead)fail(true)}))
  return ()=>{dead=true;cancelAnimationFrame(id);cleanup()}
 },[plan])
 return <div className={css.scene} data-night={night}>
  <canvas ref={canvas} tabIndex={0} aria-label="Site model. Drag or press arrow keys to orbit. Pinch to zoom."/>
  {!ready&&<p>{err?'Model unavailable. Switch to Edit layout to keep planning.':'Assembling the site…'}</p>}
  <div className={css.lens}>{[
    [night?'Daylight':'Evening',night?<Sun key="s"/>:<Moon key="m"/>,'night'],['Zoom in',<Plus key="p"/>,'in'],['Zoom out',<Minus key="n"/>,'out'],['Reset camera',<RotateCcw key="r"/>,'reset']
  ].map(([label,icon,key])=><button key={String(key)} disabled={!ready} title={String(label)} aria-label={String(label)} onClick={()=>action.current(String(key))}>{icon}</button>)}</div>
  <div className={css.saveScene}><button disabled={!ready} onClick={()=>action.current('picture')}><ImageIcon/> Save image</button><button disabled={!ready} onClick={()=>action.current('file')}><Download/> 3D file</button></div>
 </div>
}

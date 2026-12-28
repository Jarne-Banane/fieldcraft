"use client";
import {useState,useEffect,useRef} from 'react'
import {Moon,Sun,Minus,Plus,Maximize,Minimize,RotateCcw,Download,Move3D} from 'lucide-react'
import {render} from './designs'
const modes=['Exterior','Open roof','Section','Plan']
type Props={slug:string;name:string;finish?:string;onFinish?:(n:string)=>void;compact?:boolean}
type Control=ReturnType<typeof import('../../../public/atelier/controller.mjs')['mount']>
export function Viewer({slug,name,finish='Natural',onFinish,compact=false}:Props){
 const [mode,change]=useState('Exterior'),[night,toggle]=useState(false),[cut,slice]=useState(.49),[wide,expand]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null),ctrl=useRef<Control|null>(null)
 useEffect(()=>{
  if(!compact&&location.hash==="#model")expand(true)
  let done=false;setReady(false);setError(false)
  import('../../../public/atelier/controller.mjs').then(m=>{
    if(done||!ref.current)return
    ctrl.current=m.mount(ref.current,slug);setReady(true)
  }).catch(e=>{console.error(e);if(!done)setError(true)})
  return ()=>{done=true;ctrl.current?.destroy();ctrl.current=null}
 },[slug])
 useEffect(()=>{ctrl.current?.update({mode,finish,night,cut})},[mode,finish,night,cut,ready])
 useEffect(()=>{
  if(!wide)return
  const prev=document.body.style.overflow;document.body.style.overflow='hidden'
  function exit(e:KeyboardEvent){if(e.key==='Escape'){expand(false);if(location.hash==='#model')history.replaceState(null,'',location.pathname)}}
  window.addEventListener('keydown',exit)
  return ()=>{document.body.style.overflow=prev;window.removeEventListener('keydown',exit)}
 },[wide])
 return <div className={'fc-stage'+(wide?' fc-expanded':'')+(compact?' fc-compact':'')}>
 {wide&&<div className="fc-fulltitle"><span>{name}</span><button onClick={()=>{expand(false);if(location.hash==='#model')history.replaceState(null,'',location.pathname)}}>{compact?'Back to utilities':'View design'}</button></div>}
 <div className="fc-modelbar">{modes.filter(v=>v!=="Open roof"||!slug.startsWith("wet-")).map(s=><button disabled={!ready} key={s} aria-pressed={mode===s} onClick={()=>{if(mode===s)ctrl.current?.reset();change(s)}}>{s}</button>)}</div>
 <div className="fc-orbit" data-mode={mode} data-night={night}>
 {!ready&&<img className="fc-cover" alt={name+' architectural model'} src={render(slug)}/>}
 <canvas ref={ref} tabIndex={0} aria-label={name+' 3D. Drag or press arrow keys to orbit, plus and minus to zoom. Home resets the view.'} style={{opacity:ready?1:0}}/>
 <div className="fc-hud">
 <button title={wide?'Exit full screen':'Full screen'} aria-label={wide?'Exit full screen':'Full screen'} onClick={()=>{if(wide&&location.hash==='#model')history.replaceState(null,'',location.pathname);expand(!wide)}}>{wide?<Minimize/>:<Maximize/>}</button>
 <button disabled={!ready} aria-label={night?'Daylight':'Evening light'} title={night?'Daylight':'Evening light'} onClick={()=>toggle(!night)}>{night?<Sun/>:<Moon/>}</button>
 <button disabled={!ready} title="Zoom in" aria-label="Zoom in" onClick={()=>ctrl.current?.zoom(1.25)}><Plus/></button>
 <button disabled={!ready} title="Zoom out" aria-label="Zoom out" onClick={()=>ctrl.current?.zoom(.8)}><Minus/></button>
 <button disabled={!ready} title="Reset camera" aria-label="Reset camera" onClick={()=>ctrl.current?.reset()}><RotateCcw/></button>
 </div>
 {mode==='Section'&&<label className="fc-slice">Cut height <input type="range" min={10} max={99} value={Math.round(cut*100)} onChange={e=>slice(Number(e.target.value)/100)}/>{Math.round(cut*100)}%</label>}
 </div>
 <div className="fc-legend"><span><Move3D size={17}/>{error?'Interactive view unavailable. Reload to try again.':!ready?'Preparing model…':mode==='Plan'?'Drag to pan · Pinch or scroll to zoom':'Drag to rotate · Pinch or scroll to zoom'}</span>
 <button disabled={!ready} onClick={()=>ctrl.current?.save()} title="Download complete model in the selected finish"><Download size={17}/>3D file</button></div>
 {onFinish&&<div className="fc-swatches"><span>Timber finish</span>{['Natural','Blond','Dark'].map((v,i)=><button key={v} aria-pressed={finish===v} onClick={()=>onFinish(v)}><i style={{background:['#b57442','#dfb883','#60402d'][i]}}/>{v}</button>)}</div>}
 </div>
}

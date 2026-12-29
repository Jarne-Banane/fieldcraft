"use client";
import {useState,useEffect,useRef} from 'react'
import {Moon,Sun,Minus,Plus,Maximize,Minimize,RotateCcw,Download,Move3D,Layers,Ruler,Check} from 'lucide-react'
import {render} from './designs'
import style from './inspector.module.css'

const modes=['Exterior','Open roof','Explode','Section','Plan']
const deepLinks:Record<string,string>={'#model':'Exterior','#explode':'Explode','#plan':'Plan','#section':'Section','#open-roof':'Open roof'}
type Props={slug:string;name:string;finish?:string;onFinish?:(n:string)=>void;compact?:boolean}
type Control=ReturnType<typeof import('../../../public/atelier/controller.mjs')['mount']>

function lengthLabel(feet:number){
 const inches=Math.round(feet*12)
 return '≈ '+Math.floor(inches/12)+'′ '+(inches%12)+'″  ·  '+(feet*.3048).toFixed(2)+' m'
}
export function Viewer({slug,name,finish='Natural',onFinish,compact=false}:Props){
 const [mode,change]=useState('Exterior'),[night,toggle]=useState(false),[cut,slice]=useState(.49),[wide,expand]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(false)
 const [spread,separate]=useState(.95),[hidden,hide]=useState<string[]>([]),[layers,setLayers]=useState<Control['layers']>([])
 const [measure,setMeasure]=useState({count:0,distance:0})
 const ref=useRef<HTMLCanvasElement>(null),ctrl=useRef<Control|null>(null)
 const available=modes.filter(v=>v!=="Open roof"||!slug.startsWith("wet-"))
 useEffect(()=>{
  function follow(){
   const requested=deepLinks[location.hash]
   if(!compact&&requested){change(requested);expand(true)}
  }
  follow()
  window.addEventListener('hashchange',follow)
  let done=false;setReady(false);setError(false)
  import('../../../public/atelier/controller.mjs').then(m=>{
    if(done||!ref.current)return
    const viewer=m.mount(ref.current,slug,(count:number,distance:number)=>setMeasure({count,distance}))
    ctrl.current=viewer;setLayers(viewer.layers);setReady(true)
  }).catch(e=>{console.error(e);if(!done)setError(true)})
  return ()=>{done=true;window.removeEventListener('hashchange',follow);ctrl.current?.destroy();ctrl.current=null}
 },[slug,compact])
 useEffect(()=>{ctrl.current?.update({mode,finish,night,cut,spread,hidden})},[mode,finish,night,cut,ready,spread,hidden])
 function close(){
  expand(false)
  if(deepLinks[location.hash])history.replaceState(history.state,'',location.pathname+location.search)
 }
 useEffect(()=>{
  if(!wide)return
  const prev=document.body.style.overflow;document.body.style.overflow='hidden'
  function exit(e:KeyboardEvent){if(e.key==='Escape')close()}
  window.addEventListener('keydown',exit)
  return ()=>{document.body.style.overflow=prev;window.removeEventListener('keydown',exit)}
 },[wide])
 function select(next:string){
  if(mode===next)ctrl.current?.reset()
  change(next)
  if(wide&&!compact&&deepLinks[location.hash]){
   const entry=Object.entries(deepLinks).find(([,label])=>label===next)
   if(entry)history.replaceState(history.state,'',location.pathname+location.search+entry[0])
  }
 }
 const plan=mode==='Plan',exploded=mode==='Explode',last=layers.length-hidden.length<=1
 const canSeparate=new Set(layers.filter(l=>!hidden.includes(l.id)).map(l=>l.tier)).size>1
 const guidance=plan?'Tap two points to measure. Drag to pan. Use the arrow keys to move the crosshair and Enter to mark a point.':'Drag or press arrow keys to orbit.'
 return <div className={'fc-stage '+style.studio+(wide?' fc-expanded':'')+(compact?' fc-compact':'')}>
 {wide&&<div className="fc-fulltitle"><span>{name}</span><button onClick={close}>{compact?'Back to utilities':'View design'}</button></div>}
 <div className={'fc-modelbar '+style.modes} role="group" aria-label="Model view">
  {available.map(s=><button disabled={!ready} key={s} aria-pressed={mode===s} onClick={()=>select(s)}>{s}</button>)}
 </div>
 <div className={'fc-orbit '+style.orbit} data-mode={mode} data-night={night}>
 {!ready&&<img className="fc-cover" alt={name+' architectural model'} src={render(slug)}/>}
 <canvas ref={ref} tabIndex={0} aria-label={name+' 3D. '+guidance+' Plus and minus to zoom. Home resets the view.'} style={{opacity:ready?1:0}}/>
 <div className="fc-hud">
 <button title={wide?'Exit full screen':'Full screen'} aria-label={wide?'Exit full screen':'Full screen'} onClick={()=>wide?close():expand(true)}>{wide?<Minimize/>:<Maximize/>}</button>
 <button disabled={!ready} aria-label={night?'Daylight':'Evening light'} title={night?'Daylight':'Evening light'} onClick={()=>toggle(!night)}>{night?<Sun/>:<Moon/>}</button>
 <button disabled={!ready} title="Zoom in" aria-label="Zoom in" onClick={()=>ctrl.current?.zoom(1.25)}><Plus/></button>
 <button disabled={!ready} title="Zoom out" aria-label="Zoom out" onClick={()=>ctrl.current?.zoom(.8)}><Minus/></button>
 <button disabled={!ready} title="Reset camera" aria-label="Reset camera" onClick={()=>ctrl.current?.reset()}><RotateCcw/></button>
 </div>
 {mode==='Section'&&<label className="fc-slice">Cut height <input type="range" min={10} max={99} value={Math.round(cut*100)} onChange={e=>slice(Number(e.target.value)/100)}/>{Math.round(cut*100)}%</label>}
 </div>
 {ready&&exploded&&<div className={style.assembly}>
   <label className={style.slider}><Layers size={18}/>Separation
     <input type="range" min={0} max={100} disabled={!canSeparate} aria-label="Separation" aria-valuetext={Math.round(spread*100)+' percent apart'} value={Math.round(spread*100)} onChange={e=>separate(Number(e.target.value)/100)}/>
     <span>{canSeparate?Math.round(spread*100)+'%':'—'}</span>
   </label>
   <div className={style.layers} role="group" aria-label="Visible layers">
    {layers.map(({id,label})=>{
      const visible=!hidden.includes(id)
      return <button key={id} disabled={last&&visible} aria-pressed={visible} title={last&&visible?'Keep at least one layer visible':(visible?'Hide ':'Show ')+label}
        onClick={()=>hide(visible?[...hidden,id]:hidden.filter(v=>v!==id))}><i>{visible&&<Check size={12} strokeWidth={3}/>}</i>{label}</button>
    })}
    <button disabled={!hidden.length} className={style.showAll} onClick={()=>hide([])}>Show all</button>
   </div>
 </div>}
 {ready&&plan&&<div className={style.ruler}>
  <Ruler size={18}/>
  <span role="status">{measure.count===2?lengthLabel(measure.distance):measure.count?'Tap the end point':'Tap two points to measure'}</span>
  {measure.count>0&&<button onClick={()=>ctrl.current?.clear()}>Clear</button>}
 </div>}
 <div className="fc-legend"><span><Move3D size={17}/>{error?'Interactive view unavailable. Reload to try again.':!ready?'Preparing model…':plan?'Model distances only · Drag to pan':exploded?'Drag to rotate · Toggle layers above':'Drag to rotate · Pinch or scroll to zoom'}</span>
 <button disabled={!ready} onClick={()=>ctrl.current?.save()} title="Download complete model in the selected finish"><Download size={17}/>3D file</button></div>
 {onFinish&&<div className="fc-swatches"><span>Timber finish</span>{['Natural','Blond','Dark'].map((v,i)=><button key={v} aria-pressed={finish===v} onClick={()=>onFinish(v)}><i style={{background:['#b57442','#dfb883','#60402d'][i]}}/>{v}</button>)}</div>}
 </div>
}

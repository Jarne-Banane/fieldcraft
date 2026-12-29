"use client"
import {useEffect,useRef,useState} from 'react'
import {Box,ClipboardCheck,Copy,Download,Grid2X2,Link2,Map,Move,Plus,RotateCw,RotateCcw,Trash2,Undo2,Redo2,X,ChevronDown,TriangleAlert,Check,Maximize2,Minimize2,Printer} from 'lucide-react'
import {link,money,render} from '../studio/designs'
import {camp,camps,clamp,angle,encode,decode,overlaps,edge,suggest,maxCount,type Plan,type Part,type Design,type Item} from './plot'
import {vistaSlug} from '../studio/films'
import {Scene} from './Scene'
import css from './land.module.css'

const currency=(value:number)=>value.toLocaleString('en-US',{style:'currency',currency:'USD'})
const key='fieldcraft-site-v1'
const nameAt=(i:number)=>'ABCDEF'[i]
function download(parts:Part[]){
 const out=[['Building','Source design','Scope','Layer','Item code','Description','Quantity','Unit','Unit price ($)','Amount ($)']]
 for(const [i,p] of parts.entries()){
   if(p.slug===vistaSlug)out.push([nameAt(i),p.name,'Finish study','','','New materials estimate required','','','',''])
   else for(const row of p.lines)out.push([nameAt(i),p.name,p.slug==='teepee-hangout'?'Shade only on existing frame':p.slug==='teepee-sleeper'?'Sleep kit':p.pod?'Utility materials':'Original shell',...row])
 }
 const text=out.map(row=>row.map(t=>'"'+t.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv;charset=utf-8;'}))
 a.download='Fieldcraft-materials.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function projectUrl(p:Design){return p.pod?'/pods/#'+p.slug:link(p.slug)}
function number(n:number){return n.toFixed(1).replace(/\.0$/,'')}
export function Planner({catalog}:{catalog:Design[]}){
 const [plan,set]=useState<Plan>(camp),[selected,select]=useState(0),[edit,editing]=useState(false)
 const [prior,back]=useState<Plan[]>([]),[future,ahead]=useState<Plan[]>([])
 const [note,report]=useState(''),[copied,copy]=useState(false),[manual,show]=useState(''),[wide,expand]=useState(false)
 const [filter,pick]=useState('All'),[settled,init]=useState(false)
 const grid=useRef<HTMLDivElement>(null),dialog=useRef<HTMLDialogElement>(null),size=useRef<HTMLDialogElement>(null)
 const drag=useRef<{id:number;idx:number;x:number;y:number;old:Plan}|null>(null)
 const bySlug=(slug:string)=>catalog.find(c=>c.slug===slug)!
 const {items,width,depth}=plan
 const parts=items.map(p=>({...bySlug(p.slug),...p}))
 const index=clamp(selected,0,items.length-1)
 const current=parts[index]
 const priced=parts.filter(p=>p.slug!==vistaSlug),partial=priced.length<parts.length
 const total=priced.reduce((s,p)=>s+Math.round(p.price*100),0)/100
 const lineCount=priced.reduce((s,p)=>s+p.lines.length,0)
 const conflicts=parts.map((p,i)=>{
  if(edge(p,plan)<-.001)return nameAt(i)+' extends beyond the lot.'
  const other=parts.findIndex((o,j)=>i!==j&&overlaps(p,o))
  return other<0?'':'Allow more space between '+[nameAt(i),nameAt(other)].sort().join(' and ')+'.'
 })
 const problems=Array.from(new Set(conflicts.filter(Boolean)))
 const materialText=partial&&!priced.length?'Unpriced':currency(total)
 const encoded=encode(plan)
 useEffect(()=>{
  const query=new URLSearchParams(location.search)
  const choice=query.get('start')
  const single=catalog.find(o=>o.slug===choice)
  const preset=camps.find(o=>o.name===choice)
  let p:Plan|null=null
  if(location.hash.startsWith('#lot=')){
   p=decode(location.hash.slice(5),catalog)
   if(!p)report('This link is incomplete. Showing the sample camp.')
  }else if(single){
   p={width:80,depth:64,items:[{slug:single.slug,x:40,y:36,angle:single.slug===vistaSlug?90:0}]}
  }else if(preset)p=preset.plan
  else{try{p=decode(localStorage.getItem(key)||'',catalog)}catch{}}
  if(p){set(p);editing(p.items.length===0)}
  init(true)
 },[catalog])
 useEffect(()=>{
  if(!settled)return
  copy(false);show('')
  const update=()=>history.replaceState(history.state,'',location.pathname+'#lot='+encoded)
  if(!drag.current){update();return}
  const timer=setTimeout(update,160)
  return ()=>clearTimeout(timer)
 },[encoded,settled])
 useEffect(()=>{
   if(!wide)return
   const prev=document.body.style.overflow;document.body.style.overflow='hidden'
   const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!dialog.current?.open&&!size.current?.open)expand(false)}
   window.addEventListener('keydown',esc)
   return ()=>{document.body.style.overflow=prev;window.removeEventListener('keydown',esc)}
 },[wide])
 function commit(next:Plan,old=plan){
  if(encode(next)===encode(old))return
  back(v=>[...v.slice(-39),old]);ahead([]);set(next);report('')
 }
 function change(k:number,value:Partial<Item>,target=plan){
  return {...target,items:target.items.map((p,i)=>i===k?{...p,...value}:p)}
 }
 function travel(reverse:boolean){
  const list=reverse?prior:future,other=reverse?future:prior
  const v=list.at(-1)
  if(!v)return
  ;(reverse?back:ahead)(list.slice(0,-1))
  ;(reverse?ahead:back)([...other,plan])
  set(v);select(0);report('');if(!v.items.length)editing(true)
 }
 function focusPanel(){
  requestAnimationFrame(()=>grid.current?.closest('.'+css.panel)?.scrollIntoView({block:'nearest'}))
 }
 function add(o:Design){
  const p=suggest(plan,parts,o)
  dialog.current?.close();focusPanel()
  if(!p){report('No free space for '+o.name+'. Enlarge the lot or move a building.');return}
  commit({...plan,items:[...items,p]});select(items.length);editing(true)
 }
 function openPicker(){
   pick('All');dialog.current?.showModal()
 }
 function shift(i:number,dx:number,dy:number,old=plan){
  const p=old.items[i]
  return change(i,{x:clamp(p.x+dx,0,width),y:clamp(p.y+dy,0,depth)},old)
 }
 function store(){
  try{localStorage.setItem(key,encoded);report('Saved on this device. The planner will reopen here.')}catch{report('Storage unavailable. Copy the link to keep this plan.')}
 }
 async function share(){
  const addr=location.origin+location.pathname+'#lot='+encoded
  try{await navigator.clipboard.writeText(addr);copy(true);setTimeout(()=>copy(false),2500)}catch{show(addr)}
 }
 function angleBy(deg:number){commit(change(index,{angle:angle(current.angle+deg)}));editing(true)}
 function remove(){
  commit({...plan,items:items.filter((_,i)=>i!==index)});select(Math.max(0,index-1))
  if(items.length===1)editing(true)
 }
 return <div className={css.page}>
 <div className={css.heading}><div><div className="fc-label">Fieldcraft studio</div><h1>Site planner</h1></div>
 <div className={css.actions}><button onClick={store}><ClipboardCheck/>Save layout</button><button onClick={share}>{copied?<Check/>:<Link2/>}{copied?'Copied':'Copy link'}</button><button onClick={()=>window.print()}><Printer/>Print</button></div></div>
 {manual&&<input className="fc-share" aria-label="Your site link" value={manual} readOnly onClick={e=>e.currentTarget.select()}/>}
 <div className={css.presets}><span>Start with</span>{camps.map(c=><button key={c.name} aria-pressed={encoded===encode(c.plan)} onClick={()=>{commit(c.plan);select(0);editing(c.plan.items.length===0)}}>{c.name}</button>)}</div>
 <div className={css.layout}>
 <div className={css.panel+' '+(wide?css.full:'')}>
  <div className={css.bar}>
   <div role="group" aria-label="Site view"><button aria-pressed={!edit} disabled={!parts.length} onClick={()=>editing(false)}><Box/>3D view</button><button aria-pressed={edit} onClick={()=>editing(true)}><Grid2X2/>Edit layout</button></div>
   <div><button title="Add building" aria-label="Add building" disabled={parts.length>=maxCount} onClick={openPicker}><Plus/></button>
   <button aria-label="Undo"  disabled={!prior.length} onClick={()=>travel(true)}><Undo2/></button><button aria-label="Redo" disabled={!future.length} onClick={()=>travel(false)}><Redo2/></button>
   <button aria-label={wide?'Exit full screen':'Full screen'} onClick={()=>expand(!wide)}>{wide?<Minimize2/>:<Maximize2/>}</button></div>
  </div>
  <div className={css.view}>
   {!edit&&settled&&<Scene plan={plan}/>}
   <div className={css.map+' '+(!edit?css.printOnly:'')}>
    <div ref={grid} className={css.lot} style={{aspectRatio:width+'/'+depth,width:'min(100cqw, '+100*width/depth+'cqh)',backgroundSize:500/width+'% '+500/depth+'%'}}>
     <span className={css.north}>N</span><div className={css.dimension}>{width} ft</div><div className={css.side}>{depth} ft</div>
     {parts.map((p,i)=><button key={i} data-issue={!!conflicts[i]} className={css.pin} aria-label={'Move '+nameAt(i)+' '+p.name} aria-pressed={i===index}
       style={{width:p.w/width*100+'%',height:p.d/depth*100+'%',left:100*p.x/width+'%',top:100*(1-p.y/depth)+'%',transform:'translate(-50%,-50%) rotate('+(-p.angle)+'deg)'}}
       onPointerDown={e=>{if(drag.current)return;e.currentTarget.setPointerCapture(e.pointerId);select(i);drag.current={id:e.pointerId,idx:i,x:e.clientX,y:e.clientY,old:plan}}}
       onPointerMove={e=>{const d=drag.current,r=grid.current?.getBoundingClientRect();if(!d||!r||e.pointerId!==d.id)return
        set(shift(d.idx,Math.round((e.clientX-d.x)*width/r.width),Math.round((d.y-e.clientY)*depth/r.height),d.old))}}
       onLostPointerCapture={e=>{const d=drag.current;if(!d||e.pointerId!==d.id)return;drag.current=null;commit(plan,d.old)}}
       onFocus={()=>select(i)} onClick={()=>select(i)}
       onKeyDown={e=>{const keys:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};const v=keys[e.key]
        if(v){e.preventDefault();commit(shift(i,v[0],v[1]))}}}>
       <img draggable="false" src={'/land/top/'+p.slug+'.webp'} alt=""/><b style={{transform:'translate(-50%,-50%) rotate('+p.angle+'deg)'}}>{nameAt(i)}</b>
     </button>)}
     {!parts.length&&<button className={css.empty} onClick={openPicker}><Plus/>Add a design</button>}
    </div>
   </div>
  </div>
  <div className={css.caption}><button onClick={()=>size.current?.showModal()}><Map/>{width} × {depth} ft <ChevronDown/></button>
  <span>{edit?'Drag buildings · 5 ft grid':'Drag to orbit · Pinch to zoom'}</span></div>
  {edit&&current&&<div className={css.rotate}><div><b>{nameAt(index)} · {current.name}</b><small>{current.x} ft east · {current.y} ft north</small></div><div>
   <button title="Turn left 15 degrees" aria-label="Turn left 15 degrees" onClick={()=>angleBy(15)}><RotateCcw/></button><span>{current.angle}°</span>
   <button title="Turn right 15 degrees" aria-label="Turn right 15 degrees" onClick={()=>angleBy(-15)}><RotateCw/></button>
   <button title="Duplicate" aria-label="Duplicate" disabled={parts.length>=maxCount} onClick={()=>add(current)}><Copy/></button>
   <button title="Remove" aria-label="Remove" onClick={remove}><Trash2/></button></div>
  </div>}
  {!!problems.length&&<p role="alert" className={css.issue}><TriangleAlert/>{problems.join(' ')}</p>}
  {note&&<p role="status" className={css.notice}>{note}</p>}
 </div>
 <aside className={css.bill}>
 <div className={css.total}><small>{partial&&priced.length?'Subtotal without Cielo Vista':'Material estimate'}</small><strong>{materialText}</strong>
 <span>{parts.length} of {maxCount} placements · {lineCount} line items</span>{partial&&<span>Cielo Vista needs a new estimate. The archived gable design is excluded.</span>}</div>
 {parts.some(p=>p.slug.startsWith('teepee-'))&&<p>Teepee totals assume an existing hangout frame and seating, plus your own bedding. Allow extra room for guy lines. <a style={{textDecoration:'underline'}} href="/teepees/#costs">Price a new frame</a></p>}
 <div className={css.list}>
 {parts.map((p,i)=><div key={i}>
  <button aria-pressed={i===index&&edit} onClick={()=>{select(i);editing(true);focusPanel()}}><b>{nameAt(i)}</b><img src={render(p.slug)} alt=""/><span>{p.name}<small>{p.slug===vistaSlug?'Finish study · Unpriced':(p.slug==='teepee-hangout'?'Shade only':p.slug==='teepee-sleeper'?'Sleep kit':p.pod?'Utility':'Shell')+' · '+currency(p.price)}</small></span><Move/></button>
  <a href={projectUrl(p)}>View design</a>
 </div>)}
 </div>
 <button className={css.add} disabled={parts.length>=maxCount} onClick={openPicker}><Plus/>{parts.length<maxCount?'Add a design':'All six spaces used'}</button>
 <button className={css.download} disabled={!parts.length} onClick={()=>download(parts)}><Download/>Download material list</button>
 <p>{partial?'The download flags Cielo Vista for separate pricing.':'Each estimate counts once per placement.'} Land, labor, site work, new finishes and shared connections need separate pricing.</p>
 </aside>
 </div>
 <section className={css.notes}><h2>Reading the plan</h2><p>Positions measure from the southwest corner to the middle of each model’s outer rectangle. Drag in one-foot steps or use the arrow keys. The grid marks five feet. Overlap warnings include stairs and roof edges, so some curved buildings may have more room than shown.</p><p>Land, paths and planting are illustrative. A clear layout still needs a site survey, access and setback checks, utility design and local review. The two Alpine house studies use a separate model format.</p></section>
 <table className={css.printOnly}><thead><tr><th>Placement</th><th>East</th><th>North</th><th>Rotation</th><th>Original materials</th></tr></thead><tbody>{parts.map((p,i)=><tr key={i}><td>{nameAt(i)} · {p.name}</td><td>{p.x} ft</td><td>{p.y} ft</td><td>{p.angle}°</td><td>{p.slug===vistaSlug?'Unpriced':currency(p.price)}</td></tr>)}</tbody></table>
 <dialog className={css.modal} ref={dialog} aria-label="Add a design">
 <div><h2>Add a design</h2><button aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button></div>
 <nav>{['All','Cabins','Houses','Pavilions','Tipis','Utility'].map(t=><button key={t} aria-pressed={filter===t} onClick={()=>pick(t)}>{t==='Tipis'?'Teepees':t}</button>)}</nav>
 <section>{catalog.filter(c=>filter==='All'||filter===c.type).map(c=><button key={c.slug} onClick={()=>add(c)}><img alt="" src={render(c.slug)}/><span>{c.name}<small>{number(c.w)} × {number(c.d)} ft overall · {c.slug===vistaSlug?'Unpriced':money(c.price)}</small></span><Plus/></button>)}</section>
 </dialog>
 <dialog className={css.modal+' '+css.size} ref={size} aria-label="Lot size">
 <div><h2>Lot size</h2><button aria-label="Close" onClick={()=>size.current?.close()}><X/></button></div>
 <p>Use 48 to 240 feet on each side. The buildings stay the same size.</p>
 <form key={width+','+depth} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const w=Number(f.get('width')),d=Number(f.get('depth'))
 commit({width:w,depth:d,items:items.map(o=>({...o,x:Math.round(o.x*w/width),y:Math.round(o.y*d/depth)}))});editing(true);size.current?.close()}}>
 <label>Width in feet<input type="number" name="width" min="48" max="240" required defaultValue={width}/></label>
 <label>Depth in feet<input type="number" name="depth" min="48" max="240" required defaultValue={depth}/></label>
 <button className={css.add}>Apply size</button></form></dialog>
 </div>
}

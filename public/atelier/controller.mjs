import {model,binaryModel} from './model.mjs'
import {cpu,assemblyTier} from './cpu.mjs'

// Group the fittings that travel with the furnished floor. The renderer
// keeps minor details separate, so each visibility switch can own two layers.
function assemblies(data){
 const tank=data.slug.startsWith('rain'),wet=data.slug.startsWith('wet-')
 const array=data.slug.startsWith('desert-solar'),pod=data.slug.startsWith('solar-')
 const layers=new Set(data.surfaces.map(s=>s[1]))
 const labels=[
  ['base',tank?'Pad':'Base'],
  ['inside',tank?'Pump':wet?'Fixtures':pod?'Power':array?'Details':'Interior'],
  ['frame','Frame'],
  ['shell',tank?'Tank':wet?'Screen':array?'Services':'Shell'],
  ['upper',/^(fibonacci|terlingua-20)/.test(data.slug)?'Ribs':'Upper'],
  ['roof',tank?'Cover':array?'Panels':data.slug.startsWith('ocotillo')?'Deck':'Roof']
 ]
 if(data.slug.startsWith("teepee-")){const names={base:"Ground",inside:"Furniture",upper:"Timber",frame:"Mast",shell:"Quilts",roof:data.slug.endsWith("hangout")?"Shade sails":"Tent fly"};for(const l of labels)l[1]=names[l[0]]||l[1]}
 return labels.map(([id,label])=>({
   id,label,tier:assemblyTier(id),
   parts:(id==='inside'?['inside','detail']:[id]).filter(v=>layers.has(v))
 })).filter(v=>v.parts.length)
}
export function mount(canvas,slug,onMeasure=(_count,_distance)=>{}){
 const data=model(slug),view=cpu(canvas,data),layers=assemblies(data)
 const {az=30,el=20}=data.camera
 const poses={'Exterior':[az,el],'Open roof':[az-8,53],'Plan':[0,90],'Section':[az,39],'Explode':[az,21]}
 const state={az,el,zoom:1,panX:0,panY:0,mode:'Exterior',cut:.49,finish:'Natural',night:false,drag:false,spread:.95,hidden:[]}
 let frame=null,rest=null,press=null,marks=[],keyboard=false
 function redraw(){
  view.render(state)
  if(state.mode==='Plan')view.annotate(marks,keyboard)
 }
 function paint(drag=false){
  state.drag=drag
  clearTimeout(rest)
  if(frame===null)frame=requestAnimationFrame(()=>{frame=null;redraw()})
  if(drag)rest=setTimeout(()=>paint(false),140)
 }
 function clear(){
  marks=[];keyboard=false
  onMeasure(0,0)
  paint()
 }
 function pick(x,y){
  if(state.mode!=='Plan')return
  // Synchronize the view if a zoom or a resize just queued a frame.
  state.drag=false
  view.render(state)
  const point=view.locate(x,y)
  if(!point)return
  if(marks.length===2)marks=[]
  marks.push(point)
  const [a,b]=marks
  onMeasure(marks.length,b?Math.hypot(b[0]-a[0],b[1]-a[1]):0)
  paint()
 }
 function reset(mode=state.mode){
  if(mode!==state.mode&&state.mode==='Plan')clear()
  state.mode=mode;[state.az,state.el]=poses[mode];state.zoom=1;state.panX=0;state.panY=0
  paint()
 }
 function spin(dx,dy){state.az-=dx;state.el=Math.max(3,Math.min(90,state.el+dy));paint(true)}
 function zoom(f,x=0,y=0){
  let z=Math.max(.55,Math.min(6,state.zoom*f));let ratio=z/state.zoom
  state.panX=x-(x-state.panX)*ratio;state.panY=y-(y-state.panY)*ratio
  state.zoom=z;paint(true)
 }
 const touch=new Map(),list=[]
 function on(k,fn,opt){canvas.addEventListener(k,fn,opt);list.push([k,fn,opt])}
 const span=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)||1
 function stop(e){
  if(!touch.has(e.pointerId))return
  touch.delete(e.pointerId)
  if(press&&e.type==='pointerup'&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<6){
   const r=canvas.getBoundingClientRect()
   pick(e.clientX-r.left,e.clientY-r.top)
  }
  press=null
  if(!touch.size)paint()
 }
 on('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId)
  const pt={x:e.clientX,y:e.clientY}
  touch.set(e.pointerId,pt);keyboard=false
  press=state.mode==='Plan'&&e.button===0&&touch.size===1?pt:null
 })
 on('pointermove',e=>{
  const a=touch.get(e.pointerId);if(!a)return
  const b={x:e.clientX,y:e.clientY},x=b.x-a.x,y=b.y-a.y
  if(press&&span(b,press)<6)return
  press=null
  const p=Array.from(touch).find(([key])=>key!==e.pointerId)?.[1];touch.set(e.pointerId,b)
  if(p){
   const r=canvas.getBoundingClientRect()
   zoom(span(b,p)/span(a,p),(a.x+p.x-r.width)/2-r.x,(a.y+p.y-r.height)/2-r.y)
   state.panX+=x/2;state.panY+=y/2
  }else if(e.shiftKey||e.buttons===2||state.mode==='Plan'){state.panX+=x;state.panY+=y;paint(true)}
  else spin(x*.38,y*.3)
 })
 on('pointerup',stop);on('pointercancel',stop);on('lostpointercapture',stop)
 on('dblclick',()=>{if(state.mode!=='Plan')reset()})
 on('contextmenu',e=>e.preventDefault())
 on('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoom(Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*.00175),e.clientX-r.x-r.width*.5,e.clientY-r.y-r.height*.5)},{passive:false})
 on('keydown',e=>{
  const moves={ArrowLeft:[12,0],ArrowRight:[-12,0],ArrowUp:[0,10],ArrowDown:[0,-10]}
  if(e.key in moves){
   e.preventDefault()
   if(state.mode==='Plan'){
    keyboard=true
    const step=e.shiftKey?1:14
    const [dx,dy]=moves[e.key]
    state.panX+=Math.sign(dx)*step;state.panY+=Math.sign(dy)*step;paint(true)
   }else spin(...moves[e.key])
  }else if(state.mode==='Plan'&&e.key==='Enter'){
   e.preventDefault();keyboard=true;pick(canvas.clientWidth/2,canvas.clientHeight/2)
  }else if(e.key==='+'||e.key==='=')zoom(1.18)
  else if(e.key==='-')zoom(.847)
  else if(e.key==='Home'){e.preventDefault();reset()}
 })
 const obs=new ResizeObserver(()=>paint());obs.observe(canvas)
 redraw()
 return {
   update({mode,finish,night,cut,spread=.95,hidden=/** @type {string[]} */([])}){
    const was=state.mode,changed=cut!==state.cut||spread!==state.spread
    const disabled=layers.filter(l=>hidden.includes(l.id))
    const omitted=disabled.length===layers.length?[]:disabled.flatMap(l=>l.parts)
    Object.assign(state,{finish,night,cut,spread,hidden:omitted})
    if(was!==mode)reset(mode);else paint(changed)
   },
   reset,zoom,clear,layers,
   save(){
    const url=URL.createObjectURL(new Blob([binaryModel(data,state.finish)],{type:'model/gltf-binary'}))
    const a=document.createElement('a');a.href=url;a.download=slug+'-'+state.finish.toLowerCase()+'.glb';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
   },
   destroy(){clearTimeout(rest);cancelAnimationFrame(frame);obs.disconnect();for(let e of list)canvas.removeEventListener(...e);view.dispose()}
 }
}

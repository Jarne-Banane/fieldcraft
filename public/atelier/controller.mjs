import {model,binaryModel} from './model.mjs'
import {cpu} from './cpu.mjs'
export function mount(canvas,slug){
 const data=model(slug),view=cpu(canvas,data)
 const {az=30,el=20}=data.camera
 const poses={'Exterior':[az,el],'Open roof':[az-8,53],'Plan':[0,90],'Section':[az,39]}
 const state={az,el,zoom:1,panX:0,panY:0,mode:'Exterior',cut:.49,finish:'Natural',night:false,drag:false}
 let frame=null,rest=null
 function paint(drag=false){
  state.drag=drag
  clearTimeout(rest)
  if(frame===null)frame=requestAnimationFrame(()=>{frame=null;view.render(state)})
  if(drag)rest=setTimeout(()=>paint(false),140)
 }
 function reset(mode=state.mode){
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
 function stop(e){touch.delete(e.pointerId);if(!touch.size)paint()}
 on('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,{x:e.clientX,y:e.clientY})})
 on('pointermove',e=>{
  let a=touch.get(e.pointerId);if(!a)return
  const b={x:e.clientX,y:e.clientY},x=b.x-a.x,y=b.y-a.y
  const p=Array.from(touch).find(([key])=>key!==e.pointerId)?.[1];touch.set(e.pointerId,b)
  if(p){zoom(span(b,p)/span(a,p));state.panX+=x/2;state.panY+=y/2}
  else if(e.shiftKey||e.buttons===2||state.mode==='Plan'){state.panX+=x;state.panY+=y;paint(true)}
  else spin(x*.38,y*.3)
 })
 on('pointerup',stop);on('pointercancel',stop);on('lostpointercapture',stop)
 on('dblclick',()=>reset())
 on('contextmenu',e=>e.preventDefault())
 on('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoom(Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*.00175),e.clientX-r.x-r.width*.5,e.clientY-r.y-r.height*.5)},{passive:false})
 on('keydown',e=>{const moves={ArrowLeft:[12,0],ArrowRight:[-12,0],ArrowUp:[0,10],ArrowDown:[0,-10]}
 if(e.key in moves){e.preventDefault();spin(...moves[e.key])}else if(e.key==='+'||e.key==='=')zoom(1.18);else if(e.key==='-')zoom(.847);else if(e.key==='Home')reset()})
 const obs=new ResizeObserver(()=>paint());obs.observe(canvas)
 view.render(state)
 return {
   update({mode,finish,night,cut}){
    let was=state.mode,changed=cut!==state.cut
    Object.assign(state,{finish,night,cut})
    if(was!==mode)reset(mode);else paint(changed)
   },
   reset,zoom,
   save(){
    const url=URL.createObjectURL(new Blob([binaryModel(data,state.finish)],{type:'model/gltf-binary'}))
    const a=document.createElement('a');a.href=url;a.download=slug+'-'+state.finish.toLowerCase()+'.glb';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
   },
   destroy(){clearTimeout(rest);cancelAnimationFrame(frame);obs.disconnect();for(let e of list)canvas.removeEventListener(...e);view.dispose()}
 }
}

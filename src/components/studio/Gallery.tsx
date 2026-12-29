"use client"
import {Play,Expand,X,ChevronLeft,ChevronRight,Layers3,Grid2X2,ScanEye,Map} from 'lucide-react'
import {useRef,useState} from 'react'
import {Panorama} from './Panorama'
import {features,sky} from './Feature'
import {link} from './designs'
import {filmLink,vistaSlug} from './films'
import v from './vista.module.css'
const plates:Record<string,string[][]>={
 [vistaSlug]:[
   ['vista-living','The sage kitchen wraps around the corner, leaving a clear path between the red front door and the bedroom.','Living room'],
   ['vista-bedroom','Morning light falls across the bed. Pale pine follows the full slope of the roof.','Bedroom'],
   ['vista-bath','A private door from the bedroom leads into the bath. Here the painted ceiling takes the place of pine.','Bathroom'],
   ['vista-deck','The chairs sit to one side of the path, keeping the view toward the timber teepee open. The distant terrain is illustrative.','Sunrise Court']],
 'chihuahuan-12x24-outpost':[['porch','The cedar screen throws a striped shadow across the porch.'],['outpost','A kitchenette and sleeping corner share one room.']],
 'ocotillo-24-hyperboloid':[['ocotillo','Two directions of straight timber give the pavilion its waist.'],['stair','The stair curls around a central post and opens onto the sky.']],
 'two-tier-central-cube-tipi':[['lantern','The band of glass brings light into the center of the tipi.'],['loft','The bed sits just below the windows of the square loft.']],
 'fibonacci-spiral-dome':[['spiral','Look up from the curved bench to the ring of rafters over the room.']]
}
export function Gallery({slug,name}:{slug:string;name:string}){
 const vista=slug===vistaSlug
 const feature=features.find(f=>f.slug===slug)
 const shots=(plates[slug]||[]).map(([file,caption,label])=>({src:'/land/'+file+'.webp',caption,label:label||'View from the model'}))
 if(feature)shots.push({src:sky(feature.image),caption:name+' in the high desert near '+feature.place+'.',label:'Concept rendering'})
 const dialog=useRef<HTMLDialogElement>(null)
 const [item,choose]=useState(0)
 function step(delta:number){choose(i=>(i+delta+shots.length)%shots.length)}
 return <>
 <div className="fc-direct">
   {!vista&&<a href={filmLink(slug)}><Play fill="currentColor" strokeWidth={1}/>Watch film</a>}
   {vista&&<a href="#open-roof"><ScanEye/>Open roof</a>}
   {slug.startsWith('chih')&&<a href="#inside"><ScanEye/>360° interior</a>}
   <a href="#explode"><Layers3/>Explode model</a><a href="#plan"><Grid2X2/>Measure plan</a><a href={'/site-plan/?start='+slug}><Map/>Place on site</a>
 </div>
 {(vista||slug.startsWith('chih'))&&<div id="inside">{vista?<Panorama cielo/>:<Panorama/>}</div>}
 {!!shots.length&&<section className="fc-gallery">
  {shots.map(({src,caption,label},i)=><figure key={src}>
    <button onClick={()=>{choose(i);dialog.current?.showModal()}} aria-label={'Enlarge '+caption}><img src={src} alt={caption} loading="lazy" width={vista?1344:undefined} height={vista?896:undefined}/><Expand/></button>
    <figcaption><i>{label}</i>{caption}</figcaption>
  </figure>)}
  <dialog ref={dialog} className={vista?'fc-preview '+v.lightbox:'fc-preview'} aria-label={name+' image'}
    onClick={()=>dialog.current?.close()} onKeyDown={e=>{
      if(!vista)return
      if(e.key==='ArrowRight')step(1)
      if(e.key==='ArrowLeft')step(-1)
    }}>
    <button aria-label="Close image"><X/></button>
    <img src={shots[item].src} alt={shots[item].caption}/>
    {vista&&<>
      <button aria-label="Previous image" className={v.prev} onClick={e=>{e.stopPropagation();step(-1)}}><ChevronLeft/></button>
      <button aria-label="Next image" className={v.next} onClick={e=>{e.stopPropagation();step(1)}}><ChevronRight/></button>
    </>}
    <p aria-live="polite">{vista&&((item+1)+' / '+shots.length+' · ')}{shots[item].label} · {shots[item].caption}</p>
  </dialog>
 </section>}
 </>
}
export function InsideLink(){
 return <div className="fc-tour"><img src="/land/outpost.webp" alt="The sleeping area in The Outpost" loading="lazy"/><div><div className="fc-kicker"><span/>360° interior</div><h2>Inside The Outpost</h2><a className="fc-button" href={link('chihuahuan-12x24-outpost')+'#inside'}><ScanEye/>Look around</a></div></div>
}

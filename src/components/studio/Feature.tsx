"use client"
import {useState,useRef,useEffect} from 'react'
import {Box,MapPin,Map,Play,Expand,X,ScanEye,Layers3,Grid2X2} from 'lucide-react'
import {link,money,rows} from './designs'
import {campLink,pair} from './teepees'
import {filmLink} from './films'
import type {ProjectCardSummary} from '@/types/project'

const duo='two-teepees'
const featureName=(slug:string)=>slug===duo?'Two Teepees':rows.find(d=>d.slug===slug)!.name
export const features=[
 {slug:duo,image:duo,intro:'An open 20-foot hangout for eight. A quilt-lined 12-foot sleeper for two.',place:'Terlingua, Texas',detail:'Why two sails?',note:'Just shade the seats that catch the late sun. Leaving most of the frame bare cuts the fabric bill and keeps the sky in view.',label:'See the cost breakdown',view:'costs'},
 {slug:'ocotillo-24-hyperboloid',image:'ocotillo-sky',intro:'Straight timbers form a curved room. A spiral stair leads to a telescope under the Big Bend sky.',place:'Terlingua, Texas',detail:'A deck above the desert',note:'The stair comes up through the center of the deck, leaving a clear ring around the edge for stargazing.',label:'Lift the deck',view:'explode'},
 {slug:'chihuahuan-12x24-outpost',image:'outpost',intro:'A screened daybed at one end, a pair of chairs at the other. A seven-foot porch catches the last light.',place:'Big Bend, Texas',detail:'The porch is a second room',note:'The shaded deck adds 168 square feet to a cabin with just 288 square feet inside. Look down through the roof to see the proportions.',label:'See the floor plan',view:'plan'},
 {slug:'terlingua-20ft-glass-dormer-tipi',image:'glass-sky',intro:'A wedge of glass interrupts the timber cone, opening a view of the mountains from the bed.',place:'Terlingua, Texas',detail:'Where two roofs meet',note:'The dormer cuts across several facets of the cone. Pull the layers apart to follow the valley back to the rafters.',label:'Separate the layers',view:'explode'},
 {slug:'rimshot-cantilever-observatory',image:'rimshot-sky',intro:'A glass room reaches fourteen feet beyond its last supports. Above it, a roof deck opens to the night sky.',place:'Big Bend, Texas',detail:'The last fourteen feet',note:'Two steel beams support the glass end. Lift the outer layers to see how far the beams reach back into the house.',label:'Inspect the frame',view:'explode'}
]
export const sky=(image:string)=>image==='outpost'?'/atelier/outpost.webp':'/land/'+image+'.webp'
export function Feature({projects}:{projects:ProjectCardSummary[]}){
 const [i,set]=useState(0),[hot,toggle]=useState(false),dialog=useRef<HTMLDialogElement>(null)
 const start=useRef<number|null>(null)
 const f=features[i],camp=f.slug===duo,design={name:featureName(f.slug)},project=projects.find(p=>p.slug===f.slug)!
 const url=camp?'/teepees/':link(f.slug)
 function change(n:number){set((n+features.length)%features.length);toggle(false)}
 useEffect(()=>{
  const id=new URLSearchParams(location.search).get('feature')
  const index=features.findIndex(j=>j.slug===id);if(index!==-1)change(index)
 },[])
 return <section className="fc-show" data-view={f.image} aria-label="Featured designs"
  onTouchStart={e=>{start.current=e.touches[0].clientX}}
  onTouchEnd={e=>{const dx=(start.current??0)-e.changedTouches[0].clientX;if(start.current!==null&&Math.abs(dx)>70)change(i+Math.sign(dx));start.current=null}}>
  <div className="fc-scene"><img key={f.slug} fetchPriority="high" src={sky(f.image)} alt={design.name+' in the high desert, architectural concept'}/></div>
  <div className="fc-width fc-spread">
   <div className="fc-intro" key={f.slug} aria-live="polite">
    <div className="fc-kicker"><span/>{camp?'Terlingua, Texas':'Featured design'}</div>
    <h1><a href={url}>{design.name}</a></h1>
    <p>{f.intro}</p>
    {camp?<><div className="fc-numbers"><span>{money(pair[0].price)} shade upgrade</span><i/><span>{money(pair[1].price)} sleep kit</span></div>
    <div className="fc-duo"><a className="fc-button" href={url}><Box/>Explore both</a><a href={campLink}><Map/>Plan the camp</a></div></>:<><div className="fc-numbers"><span>{project.footprintSqFt} ft²</span><i/>{money(project.shellCostUsd)} shell estimate</div>
    <div className="fc-duo"><a className="fc-button" href={url+'#model'}><Box/>Explore in 3D</a><a href={filmLink(f.slug)}><Play fill="currentColor" strokeWidth={1}/>Play film</a></div></>}
   </div>
   <div className="fc-film">
     <div className="fc-film-tabs" role="group" aria-label="Choose a featured design">
     {features.map((v,k)=><button key={v.slug} aria-pressed={k===i} aria-label={'Feature '+featureName(v.slug)}
       title={featureName(v.slug)} onClick={()=>change(k)}><img alt="" src={'/land/'+v.image+'-small.webp'}/></button>)}
     </div>
     <button className="fc-enlarge" onClick={()=>dialog.current?.showModal()} aria-label="Enlarge concept rendering"><MapPin/>{f.place}<i/>Concept rendering<Expand/></button>
   </div>
  </div>
  <div className="fc-hot">
   <button className="fc-spot" aria-label={'Discover '+f.detail} title={f.detail} onClick={()=>toggle(!hot)} aria-expanded={hot}><span/></button>
   {hot&&<div className="fc-reveal"><button aria-label="Close detail" onClick={()=>toggle(false)}><X size={18}/></button>
    <h2>{f.detail}</h2><p>{f.note}</p><a href={url+'#'+f.view}>{f.view==='explode'?<Layers3/>:<Grid2X2/>}{f.label}</a>
    {f.image==='outpost'?<a href={url+'#inside'}><ScanEye/>360° interior</a>:<a href={camp?campLink:'/site-plan/?start='+f.slug}><Map/>Place on site</a>}</div>}
  </div>
  <dialog ref={dialog} className="fc-preview" onClick={()=>dialog.current?.close()}><button aria-label="Close rendering"><X/></button><img src={sky(f.image)} alt={design.name+' concept'}/><p>{design.name} · Concept rendering</p></dialog>
 </section>
}

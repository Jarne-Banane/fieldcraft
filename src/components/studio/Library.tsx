"use client";
import {pair} from "./teepees"
import {useEffect,useState} from "react"
import {Box,Grid2X2,Map,Play,Clapperboard,ChevronDown,Search,SlidersHorizontal,X,Bookmark} from "lucide-react"
import type {ProjectCardSummary} from "@/types/project"
import {rows,link,money,render} from "./designs"
import {Fragment} from 'react'
import {InsideLink} from './Gallery'
import {Feature} from './Feature'
import {filmLink,filmPoster,vistaSlug} from './films'
import {Save,useSaved} from "./Save"
import {homes} from "../studies/homes"
export function Library({projects,pods}:{projects:ProjectCardSummary[],pods:{slug:string,price:number,area:number,term:string}[]}){
 const [type,setType]=useState('All'),[sort,setSort]=useState('Featured'),[query,setQuery]=useState(''),[filters,toggle]=useState(false),[only,show]=useState(false),[limit,setLimit]=useState(''),[solo,setSolo]=useState(false),[field,setField]=useState(false),[sky,setSky]=useState(false),[permit,setPermit]=useState(false),[status,setStatus]=useState('')
 const saved=useSaved()
 const [preview,flip]=useState('Films')
 const plans=preview==='Floor plans',films=preview==='Films'
 function clear(){setType('All');setQuery('');setStatus('');setLimit('');setSolo(false);setField(false);setSky(false);setPermit(false)}
 useEffect(()=>{
  function sync(){
   const h=location.hash.slice(1)
   if(h==='saved'||h==='library'){show(h==='saved');clear();requestAnimationFrame(()=>document.getElementById('library')?.scrollIntoView())}
  }sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)
 },[])
 const options=['All','Cabins','Houses','Pavilions','Tipis','Utility']
 const designs=rows.map(s=>{const p=projects.find(v=>v.slug===s.slug)!
  return {...s,area:p.footprintSqFt,price:s.slug===vistaSlug?Infinity:p.shellCostUsd,caption:'shell',image:render(s.slug),p,term:p.title+' '+p.dimensionsLabel+' '+p.type+' '+p.tagline}
 })
 const more=homes.map(h=>({slug:h.slug,name:h.title,type:'Houses',story:h.tagline,area:parseInt(h.stats[0][0].replace(',','')),price:Number(h.cost.replace(/[^0-9]/g,'')),caption:'incl. land',image:'/studies/'+h.slug+'/'+h.images[0][0]+'.webp',p:null,term:h.terms}))
 const systems=pods.map(p=>({...p,type:'Utility',name:p.slug.startsWith('rain')?'Rainwater Cistern':p.slug.startsWith('solar')?'Battery Shed':'Plumbing Wall',story:p.term,caption:'materials',p:null,image:render(p.slug)}))
 const tents=pair.map(d=>({...d,type:'Tipis',image:render(d.slug),p:null,term:'tent tipi teepee budget camp cheap canvas '+d.width+' foot'}))
 let all=[...tents,...designs,...more,...systems]
 const features=[solo,sky,field,permit,status,limit].filter(Boolean).length
 const results=all.filter(({slug,name,type:t,term,price,p,story})=>
 (!only||saved.includes(slug))&&(type==='All'||type===t)&&(!limit||price<=Number(limit))&&(!solo||p?.soloFeasible)&&(!field||p?.hasFieldPhotos)&&(!sky||p?.darkSkyCompliant)&&(!permit||p?.ircPermitExempt)&&(!status||status===p?.status)&&
 (name+' '+slug+' '+t+' '+story+' '+term).toLowerCase().replaceAll('×','x').replaceAll('tipi','teepee').includes(query.trim().toLowerCase().replaceAll('×','x').replaceAll('tipi','teepee')))
 if(sort==='Lowest cost')results.sort((a,b)=>a.price-b.price)
 if(sort==='Smallest first')results.sort((a,b)=>a.area-b.area)
 if(sort==='Largest first')results.sort((a,b)=>b.area-a.area)
 return <>
 <Feature projects={projects}/>
 <section className="fc-width fc-library" id="library">
 <div className="fc-libhead"><h2>{only?'Saved designs':'Design library'} <sup aria-live="polite">{results.length}</sup></h2>
 <div className="fc-right">
 <div className="fc-views" role="group" aria-label="Preview style">{['Films','Models','Floor plans'].map((label,k)=><button key={label} title={label} aria-label={label} aria-pressed={preview===label} onClick={()=>flip(label)}>{[<Clapperboard key="film" size={17}/>,<Box key="model" size={17}/>,<Grid2X2 key="plan" size={17}/>][k]}{label}</button>)}</div>
 <label className="fc-search"><Search size={18}/><input type="search" placeholder="Search designs" aria-label="Search designs" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <button className="fc-filter" aria-expanded={filters} onClick={()=>toggle(!filters)}><SlidersHorizontal size={17}/>Filters{features>0?' ('+features+')':''}</button>
 </div></div>
 <div className="fc-filterline"><div className="fc-tabs">
 {only&&<a href="/#library" aria-label="Exit saved designs"><Bookmark size={15} fill="currentColor"/><X size={13}/></a>}
 {options.map(t=><button key={t} aria-pressed={type===t} onClick={()=>setType(t)}>{t==='Tipis'?'Teepees':t}</button>)}</div>
 <label className="fc-sort"><select aria-label="Sort designs" value={sort} onChange={e=>setSort(e.target.value)}>{['Featured','Lowest cost','Smallest first','Largest first'].map(v=><option key={v}>{v}</option>)}</select><ChevronDown size={16}/></label>
 </div>
 {filters&&<div className="fc-filterbox">
 <label>Max. cost <input type="number" min={0} placeholder="Any" value={limit} onChange={e=>setLimit(e.target.value)}/></label>
 <label>Status <select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All stages</option>{Array.from(new Set(projects.map(p=>p.status))).map(s=><option key={s}>{s}</option>)}</select></label>
 <label><input type="checkbox" checked={solo} onChange={e=>setSolo(e.target.checked)}/>Solo builds</label>
 <label><input type="checkbox" checked={sky} onChange={e=>setSky(e.target.checked)}/>Dark sky</label>
 <label><input type="checkbox" checked={field} onChange={e=>setField(e.target.checked)}/>Field photos</label>
 <label><input type="checkbox" checked={permit} onChange={e=>setPermit(e.target.checked)}/>Small footprint exemption candidates</label>
 <button className="fc-textlink" onClick={clear}>Clear filters</button>
 <small>Filters use the source records. Confirm local permits and current costs separately. House studies marked “incl. land” cover a wider scope than shell estimates.</small></div>}
 <div className="fc-grid">
 {results.map(({name,slug,image,area,type,price,caption},i)=><Fragment key={slug}><article className="fc-item" key={slug}>
 <div className={'fc-frame'+(films?' fc-still':'')}>
 <a href={films?filmLink(slug):caption==="materials"?"/pods/#"+slug:link(slug)} aria-label={(films?'Play film for ':'View design for ')+name}><img key={preview} src={films?filmPoster(slug):plans?(slug.endsWith('-v2')?'/studies/'+slug+'/'+(slug.startsWith('mesa')?'main':'plan')+'.webp':'/land/plans/'+slug+'.webp'):image} loading={i<3?'eager':'lazy'} alt={name+(films?' at sunset':plans?' overhead study':' architectural study')}/>
 {films&&<span className="fc-watch"><Play size={15} fill="currentColor" strokeWidth={1}/>Play film</span>}</a></div>
 <a className="fc-card-title" href={caption==="materials"?"/pods/#"+slug:link(slug)}><div className="fc-title"><h3>{name}</h3></div>
 <div className="fc-meta"><span>{type==='Utility'?'Utility':type==='Tipis'?'Teepee':type.slice(0,-1)}<b>·</b>{area.toLocaleString('en-US')} ft²</span><span>{slug===vistaSlug?'Finish study':<>{money(price)} <i>{caption}</i></>}</span></div>
 </a>{!slug.endsWith('-v2')&&<div className="fc-card-actions">
 {(caption==='shell'||slug.startsWith('teepee-'))&&<a href={link(slug)+(plans?'#plan':'#explode')} aria-label={(plans?'Measure ':'Explode ')+name}>{plans?'Measure':'Explode'}</a>}
 <a href={'/site-plan/?start='+slug} aria-label={'Place '+name+' on site'}><Map size={16}/>Place on site</a></div>}<Save slug={slug} name={name}/></article>{i===5&&type==="All"&&!query&&!only&&!features&&sort==="Featured"&&<InsideLink/>}</Fragment>)}
 </div>
 {!results.length&&<div className="fc-blank">{only&&!saved.length?<><h3>Keep your favorites together.</h3><p>Use the bookmark on a design to save it on this device.</p><a className="fc-button" href="/#library">Browse designs</a></>:<><h3>No matches</h3><button className="fc-button" onClick={clear}>Reset filters</button></>}</div>}
 <section className="fc-planning"><img src="/land/camp.webp" loading="lazy" alt="Scale model of three buildings and footpaths on a desert site"/><div><p className="fc-label">Site planner</p><h2>Make a camp of it.</h2><p>Turn a porch toward the mountains. Move the guest cabin across the path. Try up to six buildings together and take the model and material list with you.</p><a className="fc-button" href="/site-plan/"><Map size={18}/>Plan your site</a></div></section>
 <div className="fc-tail"><div><p className="fc-label">Planning a build</p><h2>What fits your budget?</h2>
 <p>Compare the original material lists for up to three shells. Furniture, site work and changes to the design need separate pricing.</p></div><a className="fc-button" href="/budget/">Open budget planner</a></div>
 </section></>
}

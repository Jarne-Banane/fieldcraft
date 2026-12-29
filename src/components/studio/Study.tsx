"use client";
import {useState,useEffect,useRef} from 'react'
import {Download,ChevronDown,Link2,Check} from 'lucide-react'
import type {LoadedProject} from '@/types/project'
import {rows,link,render,money} from './designs'
import {Gallery} from './Gallery'
import {Viewer} from './Viewer'
import {Save} from './Save'
import {Vista} from './Vista'
import {vistaSlug} from './films'
import v from './vista.module.css'
import {Brief} from './Brief'
export function Study({project,children}:{project:LoadedProject;children:React.ReactNode}){
 const {meta,shopDrawingUrl,dxfUrl,cutListUrl}=project,slug=meta.slug
 const vista=slug===vistaSlug
 const design=rows.find(d=>d.slug===slug)!
 const {name,story,look,type,question}=design,[finish,set]=useState('Natural')
 const [open,toggle]=useState(false),[copied,copy]=useState(false),[manual,show]=useState(false)
 const anchor=useRef<HTMLDivElement>(null)
 const itemUrl=link(slug),dims=meta.dimensions,area=meta.footprintSqFt.toLocaleString('en-US')+' ft²',measure=dims.widthFt+' × '+dims.depthFt+' ft'
 const price=money(meta.estimatedCostUsd)
 const more=rows.filter(t=>t.slug!==slug).sort((a,b)=>Number(b.type===type)-Number(a.type===type)).slice(0,3)
 const files=[[itemUrl+'bom.csv','Material list'],[itemUrl+'build_guide.md','Build guide'],[shopDrawingUrl,'Shop drawing'],[dxfUrl,'Plan drawing'],[cutListUrl,'Cut list']].filter(([url])=>url)
 useEffect(()=>{try{const f=localStorage.getItem('wood-'+slug);if(f)set(f)}catch{}},[slug])
 function choose(f:string){set(f);try{localStorage.setItem('wood-'+slug,f)}catch{}}
 async function share(){try{await navigator.clipboard.writeText(location.origin+itemUrl);copy(true);setTimeout(()=>copy(false),2000)}catch{show(true)}}
 return <article className="fc-width fc-study">
 <div className="fc-crumb"><div><a href="/#library">Design library</a><span>/</span>{type}</div><div><button onClick={share}>{copied?<Check size={17}/>:<Link2 size={18}/>}{copied?'Copied':'Share'}</button><Save slug={slug} name={name} show/></div></div>
 {manual&&<input aria-label="Share link" className="fc-share" readOnly value={location.origin+itemUrl} onFocus={e=>e.currentTarget.select()}/>}
 {vista&&<><Vista slug={slug}/><Gallery slug={slug} name={name}/></>}
 <div id={vista?"cabin-model":undefined} className={vista?"fc-story "+v.model:"fc-story"}><Viewer slug={slug} name={name} finish={finish} onFinish={choose}/>
 <section className="fc-lead"><div className="fc-label">{vista?'Interactive model':'West Texas · Design study'}</div>{vista?<h2>Under the shed roof</h2>:<h1>{name}</h1>}
 <p>{story}</p>
 {!vista&&<dl><div><dt>Size</dt><dd>{measure}</dd></div><div><dt>Area</dt><dd>{area}</dd></div><div><dt>Shell estimate</dt><dd>{price}</dd></div></dl>}
 <p className="fc-note">{look}</p>
 <div className="fc-buttons"><Brief {...{name,slug,story,question,finish}} price={vista?'New estimate needed for the shed roof, cabin finishes and porch':price+' for the original shell materials'} size={measure+' · '+area}/><a className="fc-textlink" href="#plans">{vista?'Archived plans':'Plans & costs'}</a></div>
 </section></div>
 {!vista&&<Gallery slug={slug} name={name}/>}
 <section id="plans" className="fc-dossier">
 <div><p className="fc-label">{vista?'Archived gable design':'Original project files'}</p><h2>Plans &amp; costs</h2>
 {vista?<p>The {price} materials estimate and these files belong to an earlier gable-roof design. The shed-roof cabin, interior finishes, deck and court need a new estimate.</p>:<p>The {price} estimate covers the original shell materials. The furnished model is a design variation. Openings, finishes and outdoor features can differ from these files. Price your changes, labor, services and site work separately.</p>}
 <h3>Before building</h3><p>{question}</p><p>Have a local professional review the design for your site and permits.</p></div>
 <div className="fc-files">{files.map(([url,label])=><a key={url} href={url!} download><span>{label}</span><small>{url!.split('.').at(-1)?.toUpperCase()}</small><Download size={18}/></a>)}
 <button aria-expanded={open} onClick={()=>{toggle(!open);if(!open)setTimeout(()=>anchor.current?.scrollIntoView({block:'start'}),150)}}>{open?'Close technical workspace':'Open technical workspace'} <ChevronDown size={18}/></button>
 <small>Inspect the original assembly, itemized prices, construction notes and field records.</small></div>
 </section>
 <div ref={anchor} className="fc-archive">{open&&<><p className="fc-label">Original assembly records</p><p>Reference model only. The checks below apply to the source inputs, and do not certify the furnished design.</p>{children}</>}</div>
 <section className="fc-sub"><h2>More to explore</h2><div className="fc-grid">{more.map(s=><a href={link(s.slug)} key={s.slug}><div className="fc-frame"><img src={render(s.slug)} alt={s.name} loading="lazy"/></div>{s.name}</a>)}</div></section>
 </article>
}

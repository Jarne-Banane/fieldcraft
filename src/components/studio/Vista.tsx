"use client"
import {useRef} from 'react'
import {Expand, Play, ScanEye, X} from 'lucide-react'
import {filmLink, vistaPoster} from './films'
import v from './vista.module.css'

const alt='Cielo Vista with silver siding, a red door and a full-length timber porch facing the gravel court.'

export function Vista({slug}:{slug:string}){
  const ref=useRef<HTMLDialogElement>(null)
  return <div className="fc-story">
    <div className={v.cover}>
      <button className={v.photo} aria-label="Enlarge the east porch view" onClick={()=>ref.current?.showModal()}>
        <img src={vistaPoster} alt={alt} width={1536} height={1024} fetchPriority="high"/>
        <Expand aria-hidden="true"/>
      </button>
      <a className={v.play} href={filmLink(slug)}><Play size={17} fill="currentColor"/> Watch film <small>0:28</small></a>
      <dialog className="fc-preview" ref={ref} onClick={()=>ref.current?.close()} aria-label="Cielo Vista exterior concept">
        <button aria-label="Close image"><X/></button><img src={vistaPoster} alt={alt}/><p>East porch · Proposed finish based on a construction photograph</p>
      </dialog>
    </div>
    <section className={"fc-lead "+v.intro}>
      <div className="fc-label">Terlingua, Texas · Finish study</div><h1>Cielo Vista</h1>
      <p>Four windows face the morning sun. Two light the living room, one sits above the breakfast bench and the last frames the view from bed.</p>
      <dl><div><dt>Cabin</dt><dd>16 × 32 ft</dd></div><div><dt>Footprint</dt><dd>512 ft²</dd></div><div><dt>East deck</dt><dd>32 × 12 ft</dd></div></dl>
      <p className="fc-note">The silver siding, brown fascia and openings follow the cabin under construction. The red door, porch, gravel court and interiors show the proposed finish.</p>
      <div className="fc-buttons"><a className="fc-button" href="#inside"><ScanEye size={19}/> 360° tour</a><a className="fc-textlink" href="#cabin-model">Explore the model</a></div>
    </section>
  </div>
}

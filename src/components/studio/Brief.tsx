"use client";
import {useState,useRef,useEffect} from 'react'
import {Copy,Check,Download,X,ClipboardList} from 'lucide-react'
import {vistaSlug} from './films'
import {link} from './designs'
type Info={slug:string;name:string;size:string;story:string;price:string;question:string;finish?:string}
export function Brief({slug,name,size,story,price,question,finish}:Info){
 const vista=slug===vistaSlug
 const dialog=useRef<HTMLDialogElement>(null)
 const [place,where]=useState(vista?'Terlingua, Texas':'West Texas'),[budget,howMuch]=useState(''),[wish,edit]=useState(''),[who,pick]=useState('Build it myself'),[copied,done]=useState(''),[preview,show]=useState('')
 const address=typeof window!=='undefined'?location.origin+link(slug):link(slug)
 const base=[name+' · Fieldcraft',address,'',story,'','Starting design • '+size,(vista?'Pricing':'Original estimate')+' • '+price,finish?'Wood finish • '+finish:'','Location • '+(place.trim()||'To be determined'),'Target budget • '+(budget?'$'+Number(budget).toLocaleString('en-US'):'To be determined'),'Approach • '+who,'','What I would change',wish.trim()||'Keep the original layout as a starting point.','','Question for review',question].filter(x=>x!==undefined).join('\n')
 const brief=base+'\n\nPlease return a feasibility review and a preliminary estimate separating the shell, site work, utilities, finishes, labor and contingency. Identify exclusions, decisions that change cost, and any local professional review required. This concept is for discussion only.'
 const prompt='Design one complete, site-specific variation of this Fieldcraft study. Use the brief below. Read the linked project and its model if available. State anything you cannot inspect.\n\n'+base+'\n\nBegin with an ordinary moment that makes someone want to live here. Design the route from arrival to that spot. Account for the afternoon sun, shade, privacy, wind, drainage, storage and the view. Resolve door swings, clearances, stairs, furniture, windows, joints, roof edges and the use of each outdoor space. Make every elevation intentional.\n\nWork from a single dimensioned model. Deliver a rotatable, furnished 3D study with a removable roof, a dimensioned floor plan, two sections, a human-eye view from the best seat, and a close-up of the hardest connection. Check the geometry from all sides for floating parts, blocked openings and collisions. Make a realistic material and labor breakdown with dates, locations, uncertainty, and a phase that fits the stated budget. Do not invent prices or certifications. Identify assumptions and unresolved structural, code and site issues. State what requires professional design. Keep concept geometry separate from any verified engineering work.'
 const key='fieldcraft-brief-'+slug
 useEffect(()=>{try{const data=JSON.parse(localStorage.getItem(key)||'null');if(data){where(data.place);howMuch(data.budget);edit(data.wish);pick(data.who)}}catch{}},[key])
 function save(){try{localStorage.setItem(key,JSON.stringify({place,budget,wish,who}))}catch{}}
 async function copy(text:string,label:string){
  try{await navigator.clipboard.writeText(text);done(label);setTimeout(()=>done(''),2100)}catch{show(text)}
 }
 function download(){
  const url=URL.createObjectURL(new Blob([brief],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=slug+'-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
 }
 return <><button className="fc-button" onClick={()=>{show('');dialog.current?.showModal()}}><ClipboardList size={18}/>Make a build brief</button>
 <dialog className="fc-brief" ref={dialog} onClose={save} aria-label={'Build brief for '+name}>
 <div className="fc-briefhead"><span className="fc-label">Build brief</span><button aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button></div>
 <h2>{name}</h2>
 <p>{size}{finish?' · '+finish+' timber':''}</p>
 <p>{price}.{!vista&&' Design changes need a new estimate.'}</p>
 <div className="fc-inputs"><label>Building location<input value={place} onChange={e=>where(e.target.value)} maxLength={150}/></label>
 <label>Total budget ($)<input min="0" type="number" placeholder="Undecided" value={budget} onChange={e=>howMuch(e.target.value.startsWith("-")?"":e.target.value)}/></label>
 <label>Who will build it?<select value={who} onChange={e=>pick(e.target.value)}>{['Build it myself','Hire a builder','Build with help'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>What would you change?<textarea rows={3} placeholder="Where’s the best view? Who gets the morning sun? What has to fit?" value={wish} onChange={e=>edit(e.target.value)}/></label></div>
 <div className="fc-buttons"><button className="fc-button" onClick={download}><Download size={17}/>Download brief</button>
 <button className="fc-textlink" onClick={()=>copy(brief,'brief')}>{copied==='brief'?<><Check size={16}/>Copied</>:<><Copy size={16}/>Copy brief</>}</button></div>
 <details><summary>Design a variation with ChatGPT</summary><p>Paste this prompt into a new chat to develop the layout, model and cost plan together.</p>
 <textarea aria-label="Design prompt" readOnly value={prompt} rows={5} onFocus={e=>e.currentTarget.select()}/>
 <button className="fc-textlink" onClick={()=>copy(prompt,'prompt')}>{copied==='prompt'?'Copied':'Copy design prompt'}</button></details>
 {preview&&<textarea readOnly value={preview} aria-label="Select to copy" rows={4} onFocus={e=>e.currentTarget.select()}/>}
 <small>Drafts stay on this device. Nothing is sent to a builder.</small>
 </dialog></>
}

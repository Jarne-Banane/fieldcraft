'use client'
import {useEffect,useState,useRef} from 'react'
import {Play,Map,Sun,Moon,Box,ShoppingBasket,RotateCcw,Download,Printer,Link2,Check,Expand,X} from 'lucide-react'
import {Viewer} from '@/components/studio/Viewer'
import {Save} from '@/components/studio/Save'
import {filmLink} from '@/components/studio/films'
import {link,money} from '@/components/studio/designs'
import {campLink,pair,day,night,newFrame,dollars,Supply} from '@/components/studio/teepees'
import s from './camp.module.css'

const stories=[
 {role:'Open timber teepee',alt:'A row of seats faces the West Texas mountains through an open timber frame.',
  intro:'Eight seats, two little patches of shade and a clear view of the ridge.',
  lead:'Start with the chairs.',body:'Set two five-foot benches across from each other, then angle a pair of folding chairs toward the view. The middle stays open for a low table. Nobody has to climb over a bench to get in.',
  detail:'Follow the afternoon shade.',note:'Sit there at the hour you actually use the place. Mark where the sun hits the seats. Fit two removable mesh panels to those bays and leave the rest open. The sails need measuring and trimming before the edges are bound.',
  dims:['20 feet','17 ft 4 in','8 seats'],shape:'Eight sides, measured across opposite feet. The shaded area moves with the sun. The price assumes an existing, checked frame and furniture.',
  tip:'Choose Open roof to lift off the sails, then Plan to see the path between the benches.'},
 {role:'Insulated sleeping teepee',alt:'Two rust-striped beds flank a slender center pole inside a quilt-lined sleeping teepee.',
  intro:'Two beds, a quilted liner and a lantern between the pillows.',
  lead:'A bed on each side.',body:'The single center pole keeps the tent inexpensive. Two narrow pads leave a route in from the door. The budget pads are six feet long. For taller sleepers, measure an 80-inch run in Plan and check headroom under the slope.',
  detail:'A warm edge to the room.',note:'An independent low frame holds removable quilt panels behind the pillows and along both sides. Keep an air gap behind them and leave the door, low vents and peak clear. The foam beneath each bed slows heat loss to the ground.',
  dims:['12 feet','8 ft 2 in','2 beds'],shape:'A twelve-sided study based on a nominal 12-foot tent. The budget uses a polyester shell. The pale canvas and finished bedding in the illustration are styling ideas.',
  tip:'Choose Explode to separate the outer fabric, then toggle Quilts to see the liner. The center pole stays between the two pads.'}
]
const sources=[
 ['Big Bend winds','https://www.nps.gov/bibe/planyourvisit/campground_rules.htm'],
 ['Lightning safety','https://www.weather.gov/safety/lightning-tips'],
 ['Tent ventilation','https://support.cascadedesigns.com/hc/en-us/articles/35376984957459-How-do-I-prevent-or-reduce-tent-condensation'],
 ['Carbon monoxide','https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Portable-Heaters--Camping-Equipment']
]
type Prices=Record<string,string>
type Settings={frame:boolean;prices:Prices;reuse:string[]}
const empty:Settings={frame:false,prices:{},reuse:[]}
const cache='fc-teepee-prices-v1'

function Budget(){
 const [{frame,prices,reuse},set]=useState(empty)
 const [ready,mount]=useState(false)
 useEffect(()=>{
   try{
     const v=JSON.parse(localStorage.getItem(cache)||'null')
     if(v&&typeof v.frame==='boolean'&&v.prices&&typeof v.prices==='object'&&Array.isArray(v.reuse))set(v)
   }catch{}
   mount(true)
 },[])
 useEffect(()=>{if(ready)try{localStorage.setItem(cache,JSON.stringify({frame,prices,reuse}))}catch{}},[ready,frame,prices,reuse])
 const lists=[frame?[...day,...newFrame]:day,night]
 const unit=(line:Supply)=>prices[line.id]??(line.cents/100).toFixed(2)
 const price=(line:Supply)=>Math.max(0,Math.min(10000000,Math.round(Number(unit(line))*100)||0))
 const cost=(line:Supply)=>reuse.includes(line.id)?0:price(line)*line.quantity
 const totals=lists.map(items=>items.reduce((n,l)=>n+cost(l),0))
 const all=totals[0]+totals[1]
 const edit=(key:string,value:string)=>set({frame,reuse,prices:{...prices,[key]:value}})
 function download(){
  const values=[['Teepee','Item','Quantity','Unit price ($)','Reuse','Amount ($)','Price basis']]
  lists.forEach((list,i)=>list.forEach(line=>values.push([pair[i].name,line.label,''+line.quantity,(price(line)/100).toFixed(2),reuse.includes(line.id)?'Yes':'No',(cost(line)/100).toFixed(2),prices[line.id]!==undefined?'Edited locally':line.source||'Planning allowance'])))
  values.push(['Pair',frame?'New frame allowance':'Hangout frame and furniture already owned','','','',(all/100).toFixed(2),'Before labor, delivery, taxes, bedding, site work or engineering'])
  values.push(['Concept only','No verified wind or temperature ratings. Review fit, attachments and anchoring first.'])
  const file=new Blob(['\uFEFF',values.map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'})
  const a=document.createElement('a')
  a.download='Fieldcraft-Two-Teepees.csv';a.href=URL.createObjectURL(file);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 return <section className={s.costs} id="costs">
  <div className={s.heading}>
    <div><div className="fc-label">Materials for both teepees</div><h2>What would you spend?</h2></div>
    <div className={s.total} aria-live="polite"><small>Pair estimate</small><strong>{dollars(all)}</strong></div>
  </div>
  <p className={s.explain}>Choose a starting point, edit the unit prices and check anything you already own. The site planner uses the original kit estimates.</p>
  <div className={s.switcher} role="group" aria-label="Hangout starting point">
    {['Reuse frame & seats','Start from scratch'].map((label,i)=><button key={label} aria-pressed={frame===!!i} onClick={()=>set({frame:!!i,prices,reuse})}>{label}</button>)}
  </div>
  <div className={s.lists}>{lists.map((items,i)=><section className={s.list} key={i}>
    <div><h3>{i?'Sleep kit':frame?'Hangout with frame':'Shade upgrade'}</h3><strong>{dollars(totals[i])}</strong></div>
    <div className={s.row}><span>Material</span><span>Count</span><span>Price each</span><span>Own</span></div>
    {items.map(line=>{
      const on=reuse.includes(line.id)
      return <div className={s.row} key={line.id} data-owned={on}>
        <div>{line.label}<small>{line.source?<a href={line.source} target="_blank" rel="noreferrer">{line.store}</a>:'Allowance'}{prices[line.id]!==undefined?' · edited':''}</small></div>
        <span>{line.quantity}</span>
        <label><span>$</span><input type="number" inputMode="decimal" step="0.01" min={0} max={100000} aria-label={line.label+' unit price'} disabled={on}
         value={unit(line)} onChange={e=>{const v=e.currentTarget.value;if(+v>=0&&+v<=100000)edit(line.id,v)}}
         onFocus={e=>e.currentTarget.select()} onBlur={()=>{if(prices[line.id]!==undefined)edit(line.id,unit(line)===''?(line.cents/100).toFixed(2):(price(line)/100).toFixed(2))}}/></label>
        <input type="checkbox" aria-label={'Already own '+line.label} checked={on} onChange={()=>set({frame,prices,reuse:on?reuse.filter(x=>x!==line.id):[...reuse,line.id]})}/>
      </div>
    })}
    <p>{i?'Bring bedding suited to the forecast. The liner is a prototype using four light quilts as fabric stock. Check the actual vent and door geometry before cutting.':frame?'The stock allowance uses sixteen 20-foot boards as a pricing reference. A local design review must establish the actual sizes, bracing, connections and anchors.':'Covers two sails and an allowance to fit them to a suitable existing frame. Verify the frame, attachments and foundations before adding fabric.'}</p>
  </section>)}</div>
  <div className={s.bottom}>
    <button className="fc-button" onClick={download}><Download/>Download list</button>
    <button onClick={()=>window.print()}><Printer/>Print estimate</button>
    <button onClick={()=>set(empty)}><RotateCcw/>Reset prices</button>
  </div>
  <p className={s.fine}>December 2026 reference prices and allowances. Store, availability and delivery vary. Excludes labor, tax, shipping, site preparation, engineering, permits, bedding, lights and decor.</p>
 </section>
}

export function Teepees(){
 const [selected,pick]=useState(0),[copied,copy]=useState(false),[manual,show]=useState('')
 const [ready,mount]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const tent=pair[selected],story=stories[selected]
 useEffect(()=>{
   if(!ready||location.hash!=="#costs")return
   const id=requestAnimationFrame(()=>document.getElementById("costs")?.scrollIntoView({behavior:"instant"}))
   return ()=>cancelAnimationFrame(id)
 },[ready])
 const photo='/teepees/'+tent.photo+'.webp'
 useEffect(()=>{
   function sync(){pick(new URLSearchParams(location.search).get('view')==='sleeper'?1:0);show('');copy(false)}
   sync();mount(true);window.addEventListener('popstate',sync)
   return ()=>window.removeEventListener('popstate',sync)
 },[])
 function select(i:number){
   if(selected===i)return
   history.pushState({},'',link(pair[i].slug))
   pick(i);show('');copy(false)
 }
 async function share(){
  const url=location.origin+link(tent.slug)
  try{await navigator.clipboard.writeText(url);copy(true);setTimeout(()=>copy(false),2400)}catch{show(url)}
 }
 const switcher=<div className={s.selector} role="group" aria-label="Choose a teepee">
    {pair.map((d,i)=><button key={d.slug} aria-pressed={selected===i} onClick={()=>select(i)}>{i?<Moon/>:<Sun/>}{i?'Sleeper':'Hangout'}</button>)}
 </div>
 return <div className={s.page}>
 <section className={s.hero}>
   <img className={s.photo} key={photo} fetchPriority="high" src={photo} alt={story.alt}/>
   <div className={'fc-width '+s.cover}>
     <div className={s.text}>
       <div className="fc-kicker"><span/>{story.role}</div>
       <h1>{tent.name}</h1>
       <p>{story.intro}</p>
       <div className={s.buttons}>
        <a href="#studio"><Box/>See in 3D</a>
        <a href={filmLink(tent.slug)}><Play fill="currentColor"/>Watch film</a>
       </div>
     </div>
     <div className={s.heroFoot}>{switcher}<button aria-label="Enlarge concept image" onClick={()=>dialog.current?.showModal()}><span>Concept rendering</span><Expand/></button></div>
   </div>
   <dialog ref={dialog} className="fc-preview" onClick={()=>dialog.current?.close()}><button aria-label="Close"><X/></button><img src={photo} alt={story.alt}/><p>{tent.name} · Concept rendering</p></dialog>
 </section>
 <div className="fc-width">
   <div className={s.belt}><div>{story.dims.map((d,i)=><div key={i}><small>{['Span','Peak','Layout'][i]}</small><strong>{d}</strong></div>)}<a href="#costs"><small>{tent.caption}</small><strong>{money(tent.price)}</strong></a></div>
   <div><a href="#costs"><ShoppingBasket/>Kit costs</a><a href={campLink}><Map/>Plan the pair</a></div></div>
   <section id="studio" className={s.studio}>
    <div className={s.top}><div className="fc-label">Inside the design</div>{switcher}</div>
    <div className={s.spread}>
     <div>{ready&&<Viewer key={tent.slug} slug={tent.slug} name={tent.name}/>}</div>
     <article>
       <h2>{story.lead}</h2><p>{story.body}</p><h3>{story.detail}</h3><p>{story.note}</p>
       <p className={s.tip}>{story.tip}</p>
       <div className={s.actions}><Save show slug={tent.slug} name={tent.name}/><button onClick={share}>{copied?<Check/>:<Link2/>}{copied?'Copied':'Copy link'}</button></div>
       {manual&&<input readOnly value={manual} className="fc-share" aria-label="Design link" onFocus={e=>e.currentTarget.select()}/>}
     </article>
    </div>
    <p className={s.fine}>{story.shape}</p>
   </section>
   <Budget/>
   <section className={s.pair}>
    <img loading="lazy" src="/land/two-teepees.webp" alt="The pair at dusk in the Chihuahuan Desert"/>
    <div><div className="fc-kicker"><span/>Two teepees</div><h2>Leave a little space.</h2><p>Walk from the table to bed without passing through the middle of the gathering. Turn both openings toward the view.</p>
    <a className="fc-button" href={campLink}><Map/>Arrange the camp</a></div>
   </section>
   <section className={s.field}><h2>Before the first night</h2><div><p>Both concepts are for fair weather. Neither has a tested wind or temperature rating. Have a local professional check the site, structure, added fabric loads and anchors. Keep clear of washes. Take the sails down in calm weather before wind picks up.</p>
    <p>Keep the exit and vents clear. Dry the quilts after use. Use battery lighting and keep flames, stoves and fuel heaters outside. At thunder, move to a substantial building or an enclosed metal-roof vehicle with windows up. Wait at least 30 minutes after the last thunder.</p>
    <div>{sources.map(([name,url])=><a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}</div></div>
   </section>
 </div></div>
}

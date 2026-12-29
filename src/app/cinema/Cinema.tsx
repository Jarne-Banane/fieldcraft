"use client"

import {useEffect,useRef,useState} from 'react'
import {Captions,Check,Download,ListVideo,Maximize,Minimize,Pause,Play,Repeat,RotateCcw,Share2,SkipBack,SkipForward,Volume2,VolumeX} from 'lucide-react'
import {filmLink,filmPoster,filmSource,reel,vistaSlug} from '@/components/studio/films'
import s from './cinema.module.css'

type Film={slug:string;name:string;caption:string;design:string;details:string;detailsLabel:string}
const shotLength=4
const tour=[
 ['East porch','A six-foot stair lines up with the offset front door.'],
 ['Breakfast table','Four green chairs pull up to a breakfast table on the open deck.'],
 ['Sage kitchen','A low run of cabinets follows the back wall beneath the sloping ceiling.'],
 ['Living room','Two tall windows bring morning light to the olive sofa.'],
 ['Bedroom','A California king faces east across the deck.'],
 ['Sunrise Court','Two chairs face the ridge from a pocket of gravel beyond the steps.'],
 ['Last light','The silver ribs of the cabin catch the last light over Terlingua.']
]
function clock(value:number){
 const seconds=Math.floor(value)||0
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

export function Cinema({films,collectionSize}:{films:Film[];collectionSize:number}){
 // The collection print and each standalone film share one video element.
 // Swapping its source preserves fullscreen and a user's playback gesture.
 const [selected,setSelected]=useState(-1),[time,setTime]=useState(0),[length,setLength]=useState(0)
 const [playing,setPlaying]=useState(false),[waiting,setWaiting]=useState(false),[failed,setFailed]=useState(false)
 const [muted,mute]=useState(false),[captions,setCaptions]=useState(true),[continuous,setContinuous]=useState(false)
 const [wide,expand]=useState(false),[idle,setIdle]=useState(false),[copied,setCopied]=useState(false),[manual,setManual]=useState('')
 const [peek,setPeek]=useState<number|null>(null)
 const video=useRef<HTMLVideoElement>(null),screen=useRef<HTMLDivElement>(null)
 const sleep=useRef(0),sequence=useRef(0),shareTimer=useRef(0)
 const collection=selected<0,shot=Math.min(collectionSize-1,Math.floor(time/shotLength))
 const current=films[collection?shot:selected],slug=collection?reel:current.slug
 const vista=slug===vistaSlug,chaptered=collection||vista
 const chapterCount=vista?tour.length:collection?collectionSize:films.length
 const chapter=Math.min(chapterCount-1,shot)
 const title=collection?'Terlingua':current.name
 const duration=length||(chaptered?chapterCount*shotLength:0)
 const running=playing&&!waiting
 const preview=peek===null?null:films[Math.min(collectionSize-1,Math.floor(peek/shotLength))]
 function inspect(e:React.PointerEvent<HTMLDivElement>){
  if(!chaptered||!length)return
  const {left,width}=e.currentTarget.getBoundingClientRect()
  setPeek(Math.min(length,Math.max(0,(e.clientX-left)*length/width)))
 }
 function wake(){
  window.clearTimeout(sleep.current);setIdle(false)
  sleep.current=window.setTimeout(()=>setIdle(true),2600)
 }
 function play(){
  const v=video.current
  if(!v)return
  const id=sequence.current
  if(v.ended)v.currentTime=0
  v.play().catch(e=>{
   if(id!==sequence.current||e.name==='AbortError')return
   setWaiting(false);setPlaying(false)
   if(e.name!=='NotAllowedError')setFailed(true)
  })
 }
 function toggle(){
  const v=video.current
  if(!v)return
  if(v.paused)play()
  else v.pause()
  wake()
 }
 function select(index:number,start=true,write=true){
  const v=video.current
  if(!v)return
  const next=index<0?reel:films[index].slug
  ++sequence.current
  setSelected(index);setFailed(false);setWaiting(false);setPlaying(false)
  setLength(0);setTime(0);setCopied(false);setManual('');setPeek(null)
  if(write)history.replaceState(history.state,'',filmLink(next))
  v.pause()
  v.muted=index>=0||muted
  v.poster=filmPoster(next)
  v.src=filmSource(next)
  v.load()
  if(start)play()
  wake()
 }
 function skip(step:number){
  if(!chaptered){select((selected+step+films.length)%films.length);return}
  const v=video.current
  if(!v)return
  const index=(Math.min(chapterCount-1,Math.floor(v.currentTime/shotLength))+step+chapterCount)%chapterCount
  v.currentTime=index*shotLength
  setTime(v.currentTime)
  wake()
 }
 function end(){
  if(continuous){
   if(collection||selected<films.length-1)select(selected+1)
   else setContinuous(false)
  }
 }
 function focusScreen(){
  if(!wide)screen.current?.scrollIntoView({block:'center',behavior:'instant'})
 }
 function show(index:number){
  setContinuous(false);select(index);focusScreen()
 }
 function all(){
  setContinuous(true);select(0);focusScreen()
 }
 function sound(){
  if(!collection||!video.current)return
  video.current.muted=!muted
  mute(!muted)
  wake()
 }
 async function fullscreen(){
  wake()
  if(document.fullscreenElement){await document.exitFullscreen().catch(()=>{});return}
  if(wide){expand(false);return}
  const box=screen.current
  if(!box)return
  try{
   if(box.requestFullscreen){await box.requestFullscreen();return}
  }catch{/* Embedded browsers can disallow native fullscreen. */}
  expand(true)
 }
 async function share(){
  const url=new URL(filmLink(slug),location.origin).href
  if(navigator.share){
   try{await navigator.share({title:title+' · Fieldcraft',url});return}
   catch(e){if((e as Error).name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(url);setCopied(true)
   clearTimeout(shareTimer.current);shareTimer.current=window.setTimeout(()=>setCopied(false),2400)
  }catch{setManual(url)}
 }
 useEffect(()=>{
  function load(){
   const key=new URLSearchParams(location.search).get('film')
   const i=films.findIndex(f=>f.slug===key)
   select(i,i>=0&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches,false)
  }
  function resize(){expand(!!document.fullscreenElement)}
  load()
  window.addEventListener('popstate',load)
  document.addEventListener('fullscreenchange',resize)
  return ()=>{
   ++sequence.current;window.clearTimeout(sleep.current);window.clearTimeout(shareTimer.current)
   window.removeEventListener('popstate',load)
   document.removeEventListener('fullscreenchange',resize)
  }
  // Initial selection must wait for the browser query string on static exports.
 },[films])
 useEffect(()=>{
  if(!wide)return
  const previous=document.body.style.overflow
  document.body.style.overflow='hidden'
  function exit(e:KeyboardEvent){if(e.key==='Escape'&&!document.fullscreenElement)expand(false)}
  window.addEventListener('keydown',exit)
  return ()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',exit)}
 },[wide])
 useEffect(()=>{document.title=title+' · Fieldcraft Cinema'},[title])
 function shortcuts(e:React.KeyboardEvent){
  if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return
  if(e.key==='ArrowRight')skip(1)
  else if(e.key==='ArrowLeft')skip(-1)
  else if(e.key.toLowerCase()==='k')toggle()
  else if(e.key.toLowerCase()==='f')fullscreen()
  else if(e.key.toLowerCase()==='m')sound()
  else if(e.key.toLowerCase()==='c')setCaptions(!captions)
  else return
  e.preventDefault();wake()
 }
 const hidden=idle&&running
 return <section className={s.house}>
  <div className={s.width}>
   <header className={s.ticket}>
    <div><h1>{collection?'Terlingua':vista?'Cielo Vista':'Fieldcraft Cinema'}</h1>
      <span>{collection?'Collection film · Original score':vista?'Cabin tour · Silent':'Short film · Silent'}</span></div>
    <div className={s.share}>
     <button type="button" title="Share film" aria-label={copied?'Film link copied':'Share film'} onClick={share}>{copied?<Check/>:<Share2/>}<span>{copied?'Copied':'Share'}</span></button>
     <a href={filmSource(slug)} download={vista?'cielo-vista-tour.mp4':slug+'.mp4'} title="Download film" aria-label="Download film"><Download/><span>Download</span></a>
     <span className="sr-only" role="status">{copied?'Film link copied':''}</span>
    </div>
   </header>
   {manual&&<input aria-label="Film link" readOnly value={manual} className={s.manual} onFocus={e=>e.currentTarget.select()} autoFocus/>}

   <div className={s.screen} ref={screen} data-wide={wide} data-idle={hidden}
    onPointerMove={wake} onPointerDown={wake} onFocus={wake} onKeyDown={shortcuts}
    role="group" aria-label={title+' film player'}>
    <div className={s.picture}>
     <video ref={video} playsInline poster={filmPoster(slug)} preload="metadata" loop={!chaptered&&!continuous} aria-label={title+' architectural film'}
      onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}
      onDurationChange={e=>setLength(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}
      onPlaying={()=>{setWaiting(false);setPlaying(true);wake()}}
      onWaiting={e=>{if(!e.currentTarget.paused)setWaiting(true)}}
      onPause={()=>{setPlaying(false);setWaiting(false)}} onEnded={end}
      onError={e=>{if(e.currentTarget.error){setFailed(true);setWaiting(false);setPlaying(false)}}}/>
     {!failed&&<button type="button" className={s.glass} onClick={toggle} tabIndex={-1} aria-label={playing?'Pause film':'Play film'}>
       {!running&&<span>{waiting?<i/>:chaptered&&time>=duration?<RotateCcw/>:<Play fill="currentColor"/>}</span>}
     </button>}
     {captions&&playing&&(!chaptered||(time>1.75&&time<duration-1.75))&&<div className={s.caption}><strong>{vista?tour[chapter][0]:current.name}</strong>{!vista&&<span>{current.caption}</span>}</div>}
     {failed&&<div className={s.error}><p>The film couldn’t load.</p><button onClick={()=>select(selected)}>Try again</button><a href={filmSource(slug)}>Open video file</a></div>}
    </div>
    <div className={s.controls} onMouseEnter={()=>{window.clearTimeout(sleep.current);setIdle(false)}} onMouseLeave={wake}>
     <div className={s.bar} onPointerDown={inspect} onPointerMove={inspect} onPointerUp={()=>setPeek(null)} onPointerLeave={()=>setPeek(null)} onPointerCancel={()=>setPeek(null)}>
      {chaptered&&preview&&peek!==null&&<div aria-hidden="true" className={s.preview} style={{left:'clamp(var(--half), '+(peek*100/duration)+'%, 100% - var(--half))'}}>
       {!vista&&<img src={filmPoster(preview.slug)} alt=""/>}<span>{clock(peek)}</span><strong style={vista?{paddingLeft:58}:undefined}>{vista?tour[Math.min(chapterCount-1,Math.floor(peek/shotLength))][0]:preview.name}</strong>
      </div>}
      <div className={s.elapsed} style={{width:(duration?Math.min(100,time*100/duration):0)+'%'}}/>
      {chaptered&&<div className={s.divisions}>{Array.from({length:chapterCount-1},(_,i)=><i key={i}/>)}</div>}
      <input type="range" aria-label="Film position" aria-valuetext={clock(time)+' of '+clock(duration)}
       min={0} max={duration||1} step="0.1" value={time} disabled={!length}
       onChange={e=>{const t=Number(e.target.value);if(video.current)video.current.currentTime=t;setTime(t);wake()}}/>
     </div>
     <div className={s.keys}>
      <button onClick={()=>skip(-1)} aria-label={chaptered?'Previous shot':'Previous film'} title={chaptered?'Previous shot':'Previous film'}><SkipBack fill="currentColor"/></button>
      <button onClick={toggle} aria-label={playing?'Pause':'Play'} title={playing?'Pause':'Play'}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
      <button onClick={()=>skip(1)} aria-label={chaptered?'Next shot':'Next film'} title={chaptered?'Next shot':'Next film'}><SkipForward fill="currentColor"/></button>
      <span className={s.clock}>{clock(time)} <span>/ {clock(duration)}</span></span>
      <div className={s.space}/>
      {collection?<button onClick={sound} aria-label={muted?'Unmute':'Mute'} title={muted?'Unmute':'Mute'}>{muted?<VolumeX/>:<Volume2/>}</button>:
       <button onClick={()=>setContinuous(!continuous)} aria-label="Auto-advance" aria-pressed={continuous} title={continuous?'Loop this film':'Play next film automatically'}>{continuous?<ListVideo/>:<Repeat/>}</button>}
      <button onClick={()=>setCaptions(!captions)} aria-label="Captions" aria-pressed={captions} title={captions?'Hide captions':'Show captions'}><Captions/></button>
      <button onClick={fullscreen} title={wide?'Exit full screen':'Full screen'} aria-label={wide?'Exit full screen':'Full screen'}>{wide?<Minimize/>:<Maximize/>}</button>
     </div>
    </div>
   </div>

   <div className={s.program}>
    <div className={s.info}>
     <div className={s.label}>{collection?'On screen':vista?'Cabin tour':'Short film'}<i/>{(chaptered?chapter:selected)+1} of {chapterCount}
      {collection?<a href={filmLink(current.slug)} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();show(shot)}}>Watch this film</a>:
       <a href={filmLink(reel)} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();show(-1)}}>Collection film</a>}
     </div>
     <h2>{vista?tour[chapter][0]:current.name}</h2>
     <p>{vista?tour[chapter][1]:current.caption}</p>
    </div>
    <div className={s.actions}>
     <a href={current.design}>View design</a>
     <a href={current.details} download={current.detailsLabel==='Materials'}>{current.detailsLabel}</a>
    </div>
   </div>
   <section className={s.catalog} aria-label="Film selection">
    <div className={s.heading}><h2>All films</h2>
      <button type="button" aria-pressed={continuous} onClick={()=>continuous?setContinuous(false):all()}>{continuous?<Repeat/>:<ListVideo/>}{continuous?'Loop this film':'Play all shorts'}</button>
    </div>
    <div className={s.tiles}>
     {[{slug:reel,name:'Terlingua'},...films].map(({slug:id,name},i)=>
      <a key={id} href={filmLink(id)} aria-current={slug===id?'true':undefined} aria-label={'Play '+name}
       onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();show(i-1)}}>
       <div><img src={filmPoster(id)} alt="" loading="lazy"/><span>{id===slug&&playing?<i><b/><b/><b/></i>:<Play fill="currentColor"/>}</span></div>
       <strong>{name}</strong>{i===0&&<small>Collection film · 1:20</small>}{id===vistaSlug&&<small>Cabin tour · 0:28</small>}
      </a>)}
    </div>
   </section>
  </div>
 </section>
}

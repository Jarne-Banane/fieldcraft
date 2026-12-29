"use client";
import {useState,useEffect,useRef} from 'react'
import {usePathname} from 'next/navigation'
import {Bookmark,Menu,Sun,Moon,ChevronDown,X,CirclePlay} from 'lucide-react'
import {useTheme} from './ThemeProvider'
import {useSaved} from './studio/Save'
export function Mark(){return <svg viewBox="0 0 58 42" width="50" fill="none" aria-hidden="true">
 <circle cx="36.5" cy="9.4" r="6.5" fill="#ef9860"/><path d="M2 35 19 5l17 30M12 35l12-21m-3 21L31 18l10 17m-8-11 8-9 15 20M2 35h54" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.65"/>
 </svg>}
const tools=[['/teepees/','Two teepees'],['/tools/','Build calculators'],['/details/','Connection details'],['/pods/','Off-grid utilities'],['/leaderboard/','Design scores'],['/spec/','Project files'],['/agents/','Contribute a design']]
export function SiteHeader(){
 const path=usePathname(),home=path==='/'||path==='/teepees/'||path==='/teepees',cinema=path==='/cinema/'||path==='/cinema',{isDark,toggleTheme}=useTheme(),saved=useSaved()
 const [menu,set]=useState(false),nav=useRef<HTMLElement>(null)
 useEffect(()=>{function esc(e:KeyboardEvent){if(e.key==='Escape')set(false)}function out(e:PointerEvent){if(!nav.current?.contains(e.target as Node))set(false)}
 document.addEventListener('keydown',esc);document.addEventListener('pointerdown',out);return()=>{document.removeEventListener('keydown',esc);document.removeEventListener('pointerdown',out)}},[])
 return <header ref={nav} className={'fc-nav no-print'+(home?' fc-over':cinema?' fc-darkroom':'')}>
 <div className="fc-width"><a className="fc-brand" href="/"><Mark/>Fieldcraft</a>
 <nav><a href="/#library">Design library</a><a className="fc-film-link" href="/cinema/" aria-current={cinema?'page':undefined}><CirclePlay size={17}/>Films</a><a href="/site-plan/">Site planner</a><a href="/budget/">Budget</a>
 <button aria-expanded={menu} onClick={()=>set(!menu)}>Build tools <ChevronDown size={15}/></button></nav>
 <div className="fc-end"><a className="fc-phone-films" href="/cinema/" aria-current={cinema?'page':undefined}><CirclePlay size={18}/>Films</a><a href="/#saved" onClick={()=>set(false)}><Bookmark size={19}/><span>Saved{saved.length?' ('+saved.length+')':''}</span></a><button className="fc-toggle" aria-label={menu?'Close menu':'Open menu'} aria-expanded={menu} onClick={()=>set(!menu)}>{menu?<X/>:<Menu/>}</button></div>
 {menu&&<div className="fc-menu" onClick={()=>set(false)}>
 <a className="fc-smallnav" href="/cinema/">Films</a><a className="fc-smallnav" href="/#library">Design library</a><a className="fc-smallnav" href="/site-plan/">Site planner</a><a className="fc-smallnav" href="/budget/">Budget planner</a>
 {tools.map(([url,title])=><a href={url} key={url}>{title}</a>)}
 <button onClick={toggleTheme}>{isDark?<Sun size={17}/>:<Moon size={17}/>}{isDark?'Light theme':'Dark theme'}</button>
 </div>}</div></header>
}

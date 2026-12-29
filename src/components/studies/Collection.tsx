"use client";

import {filmLink} from "../studio/films";
import {Brief} from "../studio/Brief";
import {Save} from "../studio/Save";
import {useState} from "react";
import Link from "next/link";
import {ArrowRight, ArrowUpRight, Play, Box, Download, Expand, ChevronLeft, ChevronRight} from "lucide-react";
import {Home, homes, media, url} from "./homes";
import styles from "./collection.module.css";

function Facts({home}: {home: Home}) {
  return <dl className={styles.facts}>{home.stats.map(([value, key]) =>
    <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
}

export function FeaturedHomes(){
  const [which, setWhich] = useState(0);
  const h = homes[which];
  return <section className={styles.feature} aria-label="Alpine house studies">
    <div className={styles.selector}>
      <span className={styles.kicker}>The Alpine collection</span>
      <div>{homes.map((v,i)=><button key={v.slug} aria-pressed={i===which} onClick={()=>setWhich(i)}>
        <span>0{i+1}</span> {v.title}
      </button>)}</div>
    </div>
    <div className={styles.spread}>
      <Link className={styles.cover} href={url(h)}>
        <img fetchPriority="high" src={media(h)+h.images[0][0]+".webp"} alt={h.images[0][1]}/>
        <span>View house <ArrowUpRight size={16}/></span>
      </Link>
      <div className={styles.copy} aria-live="polite">
        <p className={styles.kicker}>Alpine, Texas &nbsp; / &nbsp; Design study</p>
        <h1>{h.title}</h1>
        <p className={styles.intro}>{h.story}</p>
        <Facts home={h}/>
        <div className={styles.controls}>
          <Link className={styles.cta} href={url(h)}>Explore the house <ArrowRight size={16}/></Link>
          <a className={styles.textLink} href={media(h)+"viewer.html"}><Box size={17}/> Open 3D</a>
        </div>
      </div>
    </div>
    <div className={styles.catalog}><h2>Building catalog</h2>
      <Link href="/budget/">Start with a budget <ArrowRight size={16}/></Link>
    </div>
  </section>
}

export function HomeCard({home:h}:{home:Home}){
  return <Link className={styles.card} href={url(h)}>
    <img loading="lazy" src={media(h)+h.images[0][0]+".webp"} alt={h.images[0][1]}/>
    <div><p className={styles.kicker}>Alpine &nbsp; / &nbsp; Design study</p>
    <h3>{h.title}<ArrowUpRight size={19}/></h3><p>{h.tagline}</p>
    <small>{h.stats[0][0]} · {h.stats[1][0]} beds / baths · {h.cost} incl. land</small></div>
  </Link>
}

function Wind(){
  const [mph,speed]=useState(115);
  const [rise,terrain]=useState(false);
  const k=.6*.00256*.94*(rise?1.30:1)*.85*.85*1.3;
  const p=k*mph*mph;
  return <section className={styles.wind}>
    <div>
      <p className={styles.kicker}>Engineering notebook &nbsp; / &nbsp; S103</p>
      <h2>How does the wall handle wind?</h2>
      <p>At about <strong>{Math.round(Math.sqrt(28/k))} mph</strong> this example reaches the proposed lower wall’s allowable shear. This is one calculation, not a failure speed or a safe wind rating. The roof, glass or anchors could govern sooner.</p>
      <a className={styles.textLink} href="/studies/mesa-house-v2/wind.pdf">Read the wind study</a>
    </div>
    <div>
      <label htmlFor="gust">Three-second gust <strong>{mph} mph</strong></label>
      <input type="range" min="60" max="180" value={mph} id="gust" onChange={e=>speed(Number(e.target.value))}/>
      <label><input type="checkbox" checked={rise} onChange={e=>terrain(e.target.checked)}/> Test 30% higher pressure from terrain</label>
      <dl className={styles.facts} aria-live="polite">
        <div><dt>Net pressure</dt><dd>{p.toFixed(1)} psf</dd></div>
        <div><dt>Wall use</dt><dd>{(100*p/28).toFixed(1)}%</dd></div>
        <div><dt>End tension</dt><dd>{(36*p/37.65).toFixed(1)} kip</dd></div>
      </dl>
      <small>Assumed open terrain, Exposure C. The X direction reaches 1,260 lb/ft at 28 psf allowable-stress pressure. Parcel wind criteria are unconfirmed.</small>
    </div>
  </section>
}

export function HomeStudy({home:h}:{home: Home}){
  const [i,select]=useState(0);
  const [tour,setTour]=useState(false);
  const base=media(h), [view,caption]=h.images[i];
  const other=homes.find(v=>v.slug!==h.slug)!;
  return <article className={styles.study}>
    <div className={styles.breadcrumb}><Link href="/#library">Design library</Link><Save show name={h.title} slug={h.slug}/></div>
    <div className={styles.heading}><h1>{h.title}</h1>
      <div className={styles.controls}><a href={filmLink(h.slug)} className={styles.textLink}><Play size={16} fill="currentColor"/>Watch film</a><a href="#plans" className={styles.textLink}>Plans &amp; costs</a>
      <a className={styles.cta} href="#tour" onClick={()=>setTour(true)}><Box size={17}/> Tour in 3D</a></div>
    </div>
    <div className={styles.story}><p className={styles.intro}>{h.story}</p><Facts home={h}/></div>
    <div className={styles.pictures}>
      <figure>
        <a href={base+view+".webp"} aria-label={"Enlarge "+caption}><img src={base+view+".webp"} alt={caption}/><Expand size={20}/></a>
        <figcaption aria-live="polite">{caption} <span>{i+1} / {h.images.length}</span></figcaption>
        <button aria-label="Previous view" onClick={()=>select((i+h.images.length-1)%h.images.length)}><ChevronLeft/></button>
        <button aria-label="Next view" onClick={()=>select((i+1)%h.images.length)}><ChevronRight/></button>
      </figure>
      <div className={styles.thumbs}>{h.images.map(([src,text],j)=><button key={src} aria-pressed={i===j} title={text} onClick={()=>select(j)}><img src={base+src+".webp"} alt={text}/></button>)}</div>
    </div>
    <section className={styles.plan} id="plans">
      <div><p className={styles.kicker}>Life at home</p><h2>{h.tagline}</h2><p>{h.plan}</p></div>
      <div><p className={styles.kicker}>Owner-build estimate</p><h2>{h.cost}</h2>
        <p>Includes $73,000 for land, grid service and a 15% reserve on nonland costs. Assumes unpaid owner labor. {h.phase}</p></div>
    </section>
    <Brief slug={h.slug} name={h.title} story={h.story} price={h.cost+" including land and unpaid owner labor"} size={h.stats[0].join(" ")} question={h.note}/>
    <section className={styles.tour} id="tour">
      <div className={styles.heading}><h2>Explore the model</h2><a href={base+"viewer.html"} className={styles.textLink}>Full screen <Expand size={16}/></a></div>
      {tour?<iframe allowFullScreen title={h.title+" interactive model"} src={base+"viewer.html"}/>:
        <button onClick={()=>setTour(true)} style={{backgroundImage:"url("+base+"frame.webp)"}}><span className={styles.cta}><Box size={18}/> Load interactive 3D</span></button>}
      <p>Drag to orbit, scroll to zoom and select a part to inspect it. Open Budget to test a different lot price.</p>
    </section>
    {h.slug==="mesa-house-v2" && <Wind/>}
    <section className={styles.plan}>
      <div><p className={styles.kicker}>Design files</p><h2>Plans &amp; field notes</h2>
      <p>These are preliminary designs for pricing and discussion. No parcel has been selected. {h.note} Obtain site-specific engineering and approvals before building.</p></div>
      <div className={styles.files}>{h.files.map(([file,label])=><a key={file} href={base+file} download><span>{label}</span><small>{file.split(".")[1].toUpperCase()}</small><Download size={17}/></a>)}
      <a href={base+"viewer.html"} download={h.slug+".html"}><span>Offline model</span><small>HTML</small><Download size={17}/></a></div>
    </section>
    <Link className={styles.next} href={url(other)}><img src={media(other)+other.images[0][0]+".webp"} alt=""/><div><p className={styles.kicker}>Also in Alpine</p><h2>{other.title}</h2></div></Link>
  </article>
}

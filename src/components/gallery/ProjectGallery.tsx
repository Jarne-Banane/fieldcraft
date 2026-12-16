"use client";
import { ModelBoundary } from "@/components/viewer/ModelBoundary";
import React from "react";
import dynamic from "next/dynamic";
import type {FieldVarianceCsvRow,ProjectCardSummary} from "@/types/project";
import Atlas from "./Atlas";

const Scene=dynamic(()=>import("./HomeTerlinguaShowcase").then(m=>m.HomeTerlinguaShowcase),{ssr:false,loading:()=> <p role="status">Loading the desert scene…</p>});

export interface PodCardSummary {
  pod_id:string; name:string; category:string; previewUrl:string; totalUsd:number;
  soloHours:number;portCount:number;footprintLabel:string;
}

export function ProjectGallery({projects,pods,variancePreview}:{
  projects:ProjectCardSummary[]; pods:PodCardSummary[]; variancePreview:FieldVarianceCsvRow[];
}) {
  return <>
    <Atlas projects={projects} showcase={<ModelBoundary preview={projects[0].thumbnailUrl} name={projects[0].title}><Scene projects={projects}/></ModelBoundary>}/>
    <section className="fc-atlas fc-extras">
      <div className="fc-row"><h2>Utility modules</h2><a href="/pods/">Explore modules ↗</a></div>
      <p className="fc-note">Basecamp and Cielo Vista have connection points for these modules.</p>
      <div className="fc-grid">{pods.map(p=><a href="/pods/" className="fc-card" key={p.pod_id}>
        <img className="fc-image" alt="" loading="lazy" src={p.previewUrl}/>
        <div className="fc-copy"><h3>{p.name}</h3><span className="fc-meta">{p.footprintLabel} · ${p.totalUsd.toLocaleString("en-US")} · {p.soloHours} hours</span></div>
      </a>)}</div>
      <div className="fc-over">
        <div className="fc-kicker">Cielo Vista field log</div><h2>What changed on site</h2>
        {variancePreview.slice(0,3).map(r=><details key={r.entry_id}><summary>{r.subsystem}</summary>
          <p>{r.field_reality_finding}</p><p>{r.field_fix_applied}</p></details>)}
        <a href="/projects/cielo-vista-16x32-cabin/?tab=log">Read all {variancePreview.length} entries ↗</a>
      </div>
    </section>
  </>;
}

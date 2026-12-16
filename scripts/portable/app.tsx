import React from "react";
import {createRoot} from "react-dom/client";
import {ThemeProvider} from "@/components/ThemeProvider";
import {SiteHeader} from "@/components/SiteHeader";
import {pageUrl} from "@/lib/route";
import Home from "@/app/page";
import Shelters from "@/app/shelters/page";
import Workshop from "@/app/workshop/page";
import Piece from "@/components/exhibit/Piece";
import {worksBySlug} from "@/lib/exhibit";
import Budget from "@/app/budget/page";
import Pods from "@/app/pods/page";
import Details from "@/app/details/page";
import Spec from "@/app/spec/page";
import Leaderboard from "@/app/leaderboard/page";
import Tools from "@/app/tools/page";
import Agents from "@/app/agents/page";
import Rain from "@/app/tools/rainwater-calculator/page";
import Span from "@/app/tools/span-calculator/page";
import Cuts from "@/app/tools/cut-list-optimizer/page";
import {ProjectWorkspace} from "@/components/workspace/ProjectWorkspace";
import * as data from "./snapshot.js";

const routes:Record<string,React.ComponentType>={"/":Home,"/workshop/":Workshop,"/shelters/":Shelters,"/budget/":Budget,"/pods/":Pods,"/leaderboard/":Leaderboard,"/tools/":Tools,
  "/tools/span-calculator/":Span,"/tools/cut-list-optimizer/":Cuts,"/tools/rainwater-calculator/":Rain,
  "/agents/":Agents,"/details/":Details,"/spec/":Spec};
function Design({model}:{model:import("@/types/project").LoadedProject}){
  const slug=model.meta.slug;
  const compatible=data.loadUtilityPods().filter((p:import("@/types/project").UtilityPod)=>p.compatible_shelters.includes(slug)&&p.snap_anchors[slug]?.length);
  return <ProjectWorkspace project={model} regionsData={data.loadRegionsData()} details={data.loadConnectionDetails()}
    compatiblePods={compatible} cieloVistaCsvRows={data.loadCieloVistaVarianceCsv()}/>;
}
function App(){
  const [url,go]=React.useState(pageUrl);
  React.useEffect(()=>{
    const navigate=()=>go(pageUrl());
    window.addEventListener("hashchange",navigate);
    return ()=>window.removeEventListener("hashchange",navigate);
  },[]);
  React.useEffect(()=>{
    window.scrollTo({top:0,behavior:"instant"});
    if(url.hash)requestAnimationFrame(()=>document.getElementById(url.hash.slice(1))?.scrollIntoView());
  },[url]);
  const Page=routes[url.pathname];
  const work=url.pathname.startsWith("/work/")&&worksBySlug.get(url.pathname.split("/")[2]);
  const model=url.pathname.startsWith("/projects/")&&data.loadProject(url.pathname.split("/")[2]);
  return <ThemeProvider><SiteHeader/><main key={url.pathname}>{Page?<Page/>:work?<Piece work={work}/>:model?<Design model={model}/>:<a href="/">Return to catalog</a>}</main>
    <footer className="mx-auto max-w-7xl py-12 px-6 text-sm">Fieldcraft · Offline edition · West Texas estimates and design studies. Check actual site conditions and local requirements before building.</footer></ThemeProvider>;
}
createRoot(document.getElementById("root")!).render(<App/>);

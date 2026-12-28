import { loadProjectCardSummaries } from "@/lib/projects";
import {loadUtilityPods} from "@/lib/platformData";
import { Library } from "@/components/studio/Library";
export default function HomePage(){
 return <Library projects={loadProjectCardSummaries()} pods={loadUtilityPods().map(p=>({slug:p.pod_id,price:p.bom_summary.total_usd,area:p.footprint_ft.width_x*p.footprint_ft.length_z,term:p.name}))}/>
}
